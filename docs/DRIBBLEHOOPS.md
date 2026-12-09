# DribbleHoops

The Sports Book's basketball: **DribbleHoops**. Five a side with five on the bench, four periods of 15:00, on the same
TV as Prize Packing, FastCar, Globall, Kickball and Beast Racing (docs/SPORTS-TV.md; Stage 1 holds for it). Same 160×120
picture, same six tones, same CRT, same low-res pixel style. The heart of it is Globall's faceoff (docs/GLOBALL.md): the
player with the ball against whoever marks them, both picking at once. What changes is the court: it is small, so every
possession ends in a shot, a turnover or a whistle inside 24 seconds; a marked player can still shoot, only worse; the
offence calls plays to work someone open; the defence chooses where to pick the ball up; a missed shot is a fight
for the rebound; and near the end of a half a coach can stop the clock and draw up one play. It is shown as basketball
is: one camera high at centre court tracking the ball, close cameras for the moments, replays squeezed into the walk
back up the court, a home crowd, two benches and two coaches.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it
(`tests/dribblehoops.mjs`); **Report** means the balance report prints it (`npm run report:dribblehoops`), to tune
against rather than pass or fail; **Lab** means open `tv.html` (DribbleHoops: match / DribbleHoops: studio; the list
beside the set jumps to any play) and look; **Game** means play it in the Sports Book. Stills without a browser:
`node tools/tv-shots.mjs dribblehoops court out.png` (also `close`, `hl`, `ft`, and `basket`, `shots`, `jukes`: a basket through to the throw-in, the flights of each kind of shot, each juke and its defender).

Where it lives: the rules and the broadcast's beats in `js/sport/dribblehoops.js`, the pictures in
`js/ui/channels/dribblehoops.js`, the teams and players in `js/content/hoopteams.js`, the numbers in
`js/content/tuning.js` (`dribblehoops`), the Book's side in `js/run.js`.

**Built** is the first pass of everything below. What is in the requirements but not on screen yet is listed under
*Not built yet*, and each requirement it touches says so. The fifth build's notes are built: quicker decisions (DR-2,
DR-4, DR-44), fouled threes rare (DR-29), nothing touching a ball on its way down (DR-45), the referee jogging and
bringing the ball out (DB-10, DB-29, DB-35), calls of players not plays (DB-22), the arc, the backboard and the net's
kick (DB-32 to DB-34), and the jukes and the defender's reactions (DB-36).

| ID | Requirement | Check |
| --- | --- | --- |
| DH-0 | DribbleHoops has its own set on the Book's wall, labelled with the sport and its line, on the floors the tuner puts it on (SB-1); its test card is replaced by the game. | Auto · Game |

## Stage 17 — The court and the teams

### The court

Distances are in **feet**, as the real court's are.

| ID | Requirement | Check |
| --- | --- | --- |
| DF-1 | The court: 94 long and 50 wide, the halfway line and centre circle, and at each end the basket (the rim 10 up, its centre 5.25 in from the baseline) on its backboard, **the paint** (16 wide, 19 from the baseline to the free-throw line), the free-throw circle and **the three-point arc** (23.75 from the basket, 22 in the corners). Along the far sideline: the home bench, the announcers' table at halfway, the visitors' bench. Every player, the referee and the ball has a place on it. | Auto · Lab |
| DF-2 | A place is read by its **range** from the basket being attacked: **at the rim** (within 4.5), **close** (the rest of the paint, and anywhere within 9), **mid-range** (out to the arc), **three** (behind the arc: a corner, a wing or the top) and **deep** (28 and beyond); and as **left, centre or right**. Behind halfway is the **backcourt**. | Auto |
| DF-3 | A player is **open** (no defender within 6), **covered** (a defender within 6 who is not set on them: closing, helping, trailing) or **marked** (a defender set within arm's reach, 3). Everything about a shot or a pass reads from these. | Auto |

### The five positions

Each plays their own part of the court at both ends.

| Position | With the ball | Their spot in the set | Without it (man to man) | Built |
| --- | --- | --- | --- | --- |
| **Point guard** (1) | Brings the ball up, sets the pace, calls the play, passes first; shoots when open and can make the three | Top of the key | Their point guard, from the pick-up point | The best handle and passing; quick; the shortest |
| **Shooting guard** (2) | Comes off screens to shoot; second ball handler | A wing | Their shooting guard, out on the arc | The best three; quick |
| **Small forward** (3) | Scores inside and out, cuts, runs the break | The other wing | Their best wing, whoever that is | A bit of everything; hops |
| **Power forward** (4) | Sets screens, finishes round the rim, shoots the mid-range | The elbow | Their power forward; the first helper in the paint | Tall, strong on the boards |
| **Centre** (5) | Screens, rolls to the rim, finishes close; rarely shoots from outside | The low block | Their centre; stays between the ball and the rim, the shot blocker | The tallest; the best rebounder and blocker; the slowest; the worst free throws |

| ID | Requirement | Check |
| --- | --- | --- |
| DP-1 | Five on the court for each side, one in each position, and five on the bench: one backup for each position. The starting five are the team's five best. | Auto |
| DP-2 | Every player has **height**, **hops**, **speed**, a **handle** (keeping it under a mark, the juke), **passing**, **shooting** from each range (close, mid, three), a **free throw**, **hands** (steals and tips), **rebounding** and **stamina**. A position's players lean as the table has it; no two are alike. | Auto |
| DP-3 | **On offence** each player makes for their spot in the set and drifts round it; one whose defender has lost them steps away into the space; when the carrier has picked up their dribble, the two nearest come to the ball to be passed to (DR-40). Spots fill: nobody stands where a teammate is. | Auto · Lab |
| DP-4 | **On defence, man to man**: each defender stays with their own player, between them and the basket: tight when that player is a pass away from the ball or near the rim, sagged toward the basket and the ball on the far side. The carrier's defender goes to **mark** them. When a carrier beats their mark, the nearest helper steps across to them, and the helper's own player is left to the one who was beaten. **In transition** (the ball won in play, or a press beaten) nobody looks for their own player: the attackers nearest the basket are picked up first, each by the defender nearest to getting in front of them. | Auto |
| DP-5 | **On defence, zone** (2-3): the guards take the top, the forwards the baseline, the centre the middle of the paint; whoever is nearest goes out to the ball as a pass is in the air, a step late to one swung across the court. | Auto · Report |
| DP-6 | **Keeping tabs**: every play, each off-ball defender can lose their player by watching the ball (more when tired, more just after a juke, a blow-by or a pass into the paint). A lost player is open until the defender recovers, a second or so. This is where open shots come from. **A side that is ahead eases off and one that is behind digs in**: the defenders of a side well ahead lose their players more, those of a side well behind less (in full at 12 points; tuner: *A side ahead eases off*). It is what keeps matches close. | Auto · Report |
| DP-7 | **Wind**: every player has a tank of it by their stamina. It drains while they are on the court, faster on a fast break and for a side pressing full court; it comes back on the bench and a little at each break and timeout. A tired player is slower, shoots worse, reads worse, loses their player more and **fouls more**. | Auto · Report |
| DP-8 | **Substitutions**, at a dead ball or a timeout only: the coach takes off a player whose wind is low for their backup, and puts the starter back when they have rested. **Foul trouble**: a player whose fouls are ahead of the match (two in the first period, three by half time, four in the third, five at any time) is sat down and **kept for the end**: they come back for the last minutes of a close match. **Well ahead** in the last period (18 points), the starters sit. Starters play most of the match and are on the court at the end of a close one. | Auto (spread) · Report |
| DP-9 | **Nobody moves as one** (GP-7). *As built: players drift round their spots and move by their own speed; a reaction time of each player's own is not in yet.* | Lab |

### The teams

| ID | Requirement | Check |
| --- | --- | --- |
| DC-1 | A league of **twelve new teams**, DribbleHoops' own (`js/content/hoopteams.js`), each with a name, a three-letter code, a uniform (light or dark, a pattern), a squad of ten with names, numbers and positions, a **coach**, and a record (won, lost, points for and against) and form. | Auto |
| DC-2 | Every player and coach is one of the twelve animals (owl, hog, fox, ant, yak, emu, olm, eel, cod, bat, asp, fly); a squad mixes them. Height is the player's, not the animal's. | Auto |
| DC-3 | **Each team plays its own way**, every match, as Globall's clubs keep their formations: its **defence** (man to man or zone), where it likes to **pick the ball up** (half court, or sat back: DR-22), the plays it leans on (DR-17), how hard it goes for offensive rebounds against getting back, and how early in the shot clock it will take a fair shot. Every way of playing has at least one team. | Auto · Report |
| DC-4 | A match puts up two different teams; the second is **at home**, and the crowd is theirs. A settled match adds to both records, kept in this browser across runs; the record before the match is shown as it stood when the bet went on. | Auto |
| DC-5 | The league: whenever a DribbleHoops match settles, and on every new floor, the other teams play too. Each of those is a match played out in full from a seed: never a result drawn. | Auto |

## Stage 18 — The rules

Everyone has a place on the court and moves by their own speed from one play to the next, so who gets where first (a
defender to the carrier, a screen to the marker, a helper to the rim, the defence back on a break) is decided by where
they stood. On top of that, the contests are picks made at once, as Globall's are.

### Marked: the faceoff

The carrier advances until a defender comes to mark them. A marked carrier **cannot advance**: they turn a shoulder
and their back to the defender, the ball on the far hand, and size it up for a moment. The faceoff is decided
**as the mark arrives**, so the move starts the moment the hold is over and play never stops for it (GB-20). While the
mark holds, there is another.

The carrier picks **run** (drive past), **juke** (a crossover, a spin, a quick side step), **pass** or **shoot**. The
marker picks **steal** (a hand at the ball), **chase** (feet moving, stay in front) or **block** (hands out and up, to
take away the clean look). Each of the marker's picks beats one of the carrier's.

| Carrier ↓ / marker → | Steal | Chase | Block |
| --- | --- | --- | --- |
| **Run** | **Stripped** (about half the time, by hands against handle): the marker has it, or it is knocked loose (DR-11). Otherwise **stopped**: the feet were set, the ball is kept and the dribble is gone (DR-40) | Gains a few feet toward the basket; still marked | **By them**: the hands were up, the feet were not. Unmarked, going to the rim |
| **Juke** | **Dodged**: the reach missed; unmarked for a moment, where they stood | **Stayed with**: the space was taken away. Nothing gained, still marked, and the dribble is gone (DR-40) | **Dodged**: a step to the side; unmarked for a moment |
| **Pass** | The pass goes (DR-7) | The pass goes | **Tipped**, if the pass has to go past the marker to a player who is not open (DR-41): a loose ball (DR-11). Otherwise the pass goes |
| **Shoot** | An **open** look: the hand went down as the shot went up | A **covered** look: a late hand | A **marked** shot: blocked, or much harder (DR-15) |

| ID | Requirement | Check |
| --- | --- | --- |
| DR-1 | A marked carrier and their marker pick at once, resolved as in the table: steal beats run, chase beats juke, block beats a pass that is forced past it and spoils the shot. **Raised hands are only in the way of a pass that goes past them**: one that goes away from the marker (back, or out to the side), or to an open player, is never tipped (DR-41). | Auto |
| DR-2 | A carrier who is **stood** when the mark arrives sizes it up with the ball protected (**a quarter to half a second**, less in the back court; it was half a second to a second: DR-44), then the move: no pause between the hold and what comes of it. A carrier **met on the move** (coming up the floor as the defender arrives) does not stop to size anything up: it is decided at once and at speed. A run keeps going; a juke that works goes round the defender and on up the floor; only a move that is read stops them. | Auto · Lab |
| DR-3 | Run gains ground and (against block) the rim; juke gains no ground but a moment unmarked, enough to shoot or pass from; near the paint a helper may step across (DP-4). | Auto |
| DR-4 | **The fifth pick: call a play** (DR-17). No marker's pick beats it, but it takes **about half a second** with the ball protected (it was a second: DR-44), and in that time a marker going for the steal has one go at the ball at a small chance. It is the only way to the **pass back** (DR-18). | Auto · Report |
| DR-5 | The picks lean to the player, the place and the clock, never always the same: point guards pass and call plays, everyone shoots more the nearer the basket and the lower the shot clock; markers put the hands up on shooters and late in the clock, reach more in the back court and on a weak handle, slide more near the paint. A marker reads the carrier a little better than a guess, by hands against handle. | Auto (spread) |
| DR-6 | A **foul on the mark** (DR-29) can come with any faceoff, most with a steal (the reach) and a run (the body). | Auto · Report |
| DR-40 | **The dribble ends when a move fails.** It is not a chance. A carrier whose move was read and who kept the ball has been stopped: the marker set their feet in front of a run (**stopped**), or stayed in front of a juke and took the space away (**stayed with**). Their dribble is gone for the rest of their time with the ball: no run, no juke, no play to call, only a pass or a shot. A run that gains a few feet keeps the dribble. Their team makes room for the pass: the two nearest come toward the ball, and each teammate in range has a chance to shake their defender and be open. A catch is a new dribble. | Auto · Report |

### Unmarked: run, pass or shoot

| ID | Requirement | Check |
| --- | --- | --- |
| DR-7 | **Players pass to the best pass they see**: each teammate is weighed by how good a shot they have from where they stand and how open they are, by whether anybody is in the way of the pass (DR-41), and by whether it has to go past the carrier's own marker. **A pass nobody is in the way of is the one they like**, and a marked carrier with one on offer passes more. A clearly open player far away is passed to: the long pass is on. Carriers pass a lot: about three passes a possession. | Auto · Report |
| DR-8 | **A pass cut out**: only by a defender **in its way** (DR-41). With one or more there, the chance rises with each of them and with the pass's length. An interception is that defender's ball, going the other way (often a break, DR-27). | Auto |
| DR-41 | **In the way, or not.** Every defender either is in the way of a pass or is not. In the way: stood in its lane (within three feet of its line, between passer and receiver, past the passer's own reach and short of the catch) and paying attention (not one who has lost their player or just been beaten). **A defender who is not in the way cannot cut the pass out, whatever else.** The carrier's own marker is in the way only of a pass that goes past them (within about 45° of where they stand). So **the pass back, and the pass out to the side, are safe**, and they are the ones carriers prefer when no shot is on. Most passes (over half) have nobody in their way. | Auto · Report |
| DR-42 | **The ball moves faster than the defence.** Every pass that is caught, each defender off the ball may be late to where they should now be (DP-6): more to a long pass swung across the court, and more again when the ball has only just been moved (a second and a third pass inside three seconds each count for more). A defender who is late has lost their player for a second or so: a shooter left like that steps into the space, and **the small forward cuts for the basket**. So moving the ball, by passes that are safe, is what finds the pass to a better shot. | Auto · Report |
| DR-43 | **An outside shot is the last thing looked for.** A shot from outside the paint (mid-range, three, deep) has to be worth more than a shot from inside it would before it is taken, and it waits for any pass that is worth more than it. With the shot clock running down it goes up as any shot does (DR-21). | Auto · Report |
| DR-44 | **Decide first, then do.** Every player with the ball, or about to have it, has already decided what they will do next before they can do it, and does it the moment they can. **The receiver decides while the pass is in the air**, from the floor as it is then: the catch goes straight into the shot, the next pass or the move, with no hold on the catch (*catch and shoot*, *catch and swing*, *catch and go*). **The passer has their next pass picked** as the dribble ends or the move fails, so a stopped carrier (DR-40) passes at once. **A juke or a run** goes the moment the mark arrives (the shorter sizing up, DR-2), and a dodge goes straight into the shot or the pass it opened. What changes is only when things happen, not what is chosen: the reads are the same, made earlier. **So the clock is not run down by waiting**: the report prints the shot clock at every shot; most shots go up with 10 or more on it, and with four or fewer about one shot in ten at most. | Auto · Report |
| DR-9 | An unmarked carrier chooses **run** (toward the basket until a defender comes to mark), **pass** or **shoot**. **Mark or give ground**: while nobody has come, they keep coming, and every foot is a better shot. With no defender between them and the basket, they go. | Auto |
| DR-10 | **Shots go up the closer the player is**, open or covered: a shot is taken when what it is worth on average (its chance times its points) is over what the clock asks, and that falls to nothing as the shot clock runs down to its last six seconds. At the rim, always. Under six seconds on either clock, whoever has it shoots. | Auto · Report |
| DR-35 | **Stepping back for three**: a player with the ball, open, within four feet inside the arc, steps back behind the line and takes the three when their three from there is worth more than their two, which for a great shooter it nearly always is and for most bigs never. The step takes a moment; if a defender closes in it the look is covered, not open. | Auto · Report |
| DR-11 | **A loose ball** (tipped, stripped, blocked) goes to the nearest player of either side by a short scramble, or out of bounds: then it is thrown in by the side that did not touch it last. A tipped pass goes out off the defender about half the time. | Auto |

### The shot

How often a shot goes in, by where and how clean the look is, for a middling shooter (the tuner's defaults):

| The shot | Open | Covered | Marked |
| --- | --- | --- | --- |
| **Dunk** (at the rim) | 97% | 95% | 80% |
| **Layup** (at the rim) | 90% | 76% | 54% |
| **Close** (the paint) | 64% | 50% | 36% |
| **Mid-range** | 50% | 38% | 27% |
| **Three** | 34% | 24% | 14% |
| **Deep** | 22% | 14% | 7% |
| **Free throw** | 80% | | |

| ID | Requirement | Check |
| --- | --- | --- |
| DR-12 | A shot goes in by its range and its look, as in the table, moved by the shooter's own shooting from that range, by their wind, and a little down when taken straight off a juke. **A hand in the face costs a lot**, and what it costs depends on the shooter: a great shooter loses about four fifths of what the table takes off, a poor one a fifth more than it. So a contested shot is a bad shot unless a great shooter takes it or the shooter has got clear (a dodge, a step back, a pass to an open player). Layups and dunks are near certain unless fouled or marked; a free throw is about four in five. | Auto · Report |
| DR-46 | **A set defence contests harder.** A hand in the face costs more with time on the shot clock (the defence is set, the hand there sooner and higher) than with it nearly gone: the table's cost at six seconds, up to 1.8 times it from sixteen (tuner: *A set defence contests harder*). And it costs a long shot most: a three 1.4 times what it costs a shot in the paint, a deep one 1.7 times, a mid-range shot halfway. So a quick contested shot early in the clock is a bad one, a contested deep shot nearly hopeless, and **the pass to an open player is worth more** (a pass nobody is in the way of is liked more, and an outside shot has to be a little better to be taken, DR-43): possessions take a little longer, and more shots miss. | Auto · Report |
| DR-13 | **Points**: two for a basket, three from behind the arc, one for a free throw. | Auto |
| DR-14 | **The dunk**: at the rim a player with the hops or the height (hops, and half of every foot over six, over a tuned mark) dunks instead of laying it in when the look is not marked: on a fast break, or off a juke or a run in the paint. | Auto · Report |
| DR-15 | **A shot with a defender set on it**: the defender jumps straight up with a hand to it. A **block is rare** (about one marked shot in fourteen between two of a height, more for a taller defender with hops): then it is a loose ball (DR-11). A block is **at the hand or on the way up** (DR-45). Otherwise it goes up as a marked shot. A defender still arriving makes it covered, not marked. | Auto |
| DR-16 | **A shot going to the rim, with a defender in the way**: the two pick at once. The shooter picks **go through** (the layup or the dunk) or **pull up** (stop short and float it: a close shot). The defender picks **set** (stop their feet and take the contact) or **jump** (straight up to block). Go through against set: a **charge** if the defender's feet had stopped in time (the defender's ball, no basket); if they were still moving to the spot, a **blocking foul** (DR-30). Go through against jump: a marked shot at the rim, blocked or made harder. Pull up against set: an open close shot. Pull up against jump: a marked close shot. A helper sat back near the paint, or in a zone, is set sooner. | Auto · Report |
| DR-45 | **Nothing touches a ball on its way down** (goaltending). A shot can only be blocked while it is **at the shooter's hand or still rising**, short of the top of its arc and short of the rim; the block happens there, and the picture shows the hand meeting the ball there. Once the ball is coming down toward the basket nobody, of either side, touches it until it has hit the rim or the backboard (or gone in): no block, no tip, no tip-in. A rebound's tip or a putback is only of a ball that has come off the rim (DR-26). | Auto (every block's touch is before the top of the arc; no touch between the top and the rim) · Lab |

### Plays

| Play | What happens | It gets |
| --- | --- | --- |
| **Reset** | The ball goes back to the player behind, usually the point guard at the top | A safe ball and a new start; costs clock |
| **Screen** | A big comes to stand in the marker's way. If it lands while the carrier still has the ball, the carrier **runs** off it, unmarked. The big's own defender then either leaves the big and takes the carrier, or stays with the big (DR-20); the big goes to the rim | A free run for the carrier; a big rolling open |
| **Give and go** | Pass to a teammate, cut hard to the basket, take it back | A layup, if the cutter's defender watched the ball |
| **Loop** | A shooter runs the baseline from one side of the key round to the other and comes out on the far wing | A catch and an open shot, if their defender was caught on the way |
| **Triangle** | The ball goes round three on one side by quick short passes | Every pass is a chance for the receiver's defender to be late: it runs until someone is open |
| **Wing** | The small forward cuts along the baseline to the rim; the pass goes over the top | A layup or a dunk for the small forward, if their defender was caught |

| ID | Requirement | Check |
| --- | --- | --- |
| DR-17 | The offence **calls plays** from the table to work a player open; each team has the ones it leans on (DC-3). At most two a possession. The plays are the team's business: the broadcast calls what the players do in them, never the play's name (DB-22). | Auto · Report |
| DR-18 | **The pass back** is never cut out and no pick beats it, but it is only on offer as a called play's first pass (the reset, or the start of the triangle): it has to wait for the call. | Auto |
| DR-19 | **Called as they set**: the first time the mark arrives in the front court the play can be called without the time it otherwise costs, and its screen has a second's start. | Auto · Report |
| DR-20 | **The screen is a race**: it only frees the carrier if it arrives before the marker has the ball off them. Once it lands, the screener's defender picks: **take the carrier** (the carrier is marked again at once, but by a big they can juke more easily) or **stay with the big** (the carrier runs free until a helper comes). | Auto · Report |

### The clocks and the press

| ID | Requirement | Check |
| --- | --- | --- |
| DR-21 | **The forced times.** **The shot clock**: 24 seconds from taking possession to a shot. **The shot always goes up**: with the clock running down (six seconds on it) the carrier shoots whatever the look, after one pass to an open teammate if there is time for it. So the clock only runs out when a shot was **knocked down** (blocked) and the offence picked the ball up with no time left: then it is the defence's ball, thrown in. That is about once in four matches. **A shot that is missed resets it**: 14 for the offence on its own rebound, 24 for the defence. **Eight seconds** to get the ball over halfway, or it is the defence's ball. Both are counted, shown and called. | Auto · Report |
| DR-22 | **After every basket** the referee brings the ball out behind the baseline of the basket it went through and hands it to the side scored on; their inbounder throws it in, generally to the point guard, and the side comes up the court (DB-35). The defence picks where to **pick the ball up**: **half court** (the carrier comes to halfway unmarked; the defence is set behind it) or **sit back** (pick up just outside the arc: the paint is full and the rim protected, but the carrier is marked late and nearer the basket), by the team's habit, four times in five. The further back the pick-up, the closer the first shot. **Full court** is not a way of playing: DR-39. | Auto · Report |
| DR-39 | **The full-court press is for a side behind late.** Only from a dead ball, in the last four minutes of the match, by the side that is behind (nine times in ten then). It is chaos, with holes in it: two defenders trap the ball, one denies the nearest pass, one sits above their own arc and one stays with the centre: the throw-in can be cut out, the trap reads the carrier better and goes for the steal more, its passes are cut out more, and the eight seconds run. But the middle of the court is empty: **a pass to halfway is open**. A press beaten that way is in transition (DP-4), its trappers behind the ball. It costs the pressing side the most wind. | Auto · Report |
| DR-23 | A coach picks between half court and sitting back by the team's habit (DC-3), and full court by the score and the clock (DR-39). | Auto |
| DR-24 | **The last shot**: with the shot clock off (under 24 left in a period) the side with the ball holds it for anything but a layup and shoots near the buzzer. A shot that has left the hand at the buzzer counts if it goes in. | Auto |

### Timeouts and the inbounds play

| ID | Requirement | Check |
| --- | --- | --- |
| DR-36 | **Timeouts**: each coach has two a half and one at least in an overtime (tuned). Only the coach of the side **with the ball** calls one, and only at a **high-leverage possession near the end of a half**: in the last two minutes of the second period, or of the fourth or an overtime with the sides within two baskets and that side not ahead by more than two; most of all with half a minute left. The clock stops, everyone gets a little wind back, substitutions are made, and the side that had the ball **keeps it**. | Auto (spread) · Report |
| DR-37 | **The inbounds play**: after a timeout the ball is thrown in from the sideline in the front court, to a play the coach has drawn up. The offence picks who it is for: **the shooter** (the best three on the floor, at the wing), **the rim** (a big at the basket) or **the safe man** (back toward halfway). The defence picks at the same time which to cover hardest. Read wrong: the target catches it open. Read right: the target is marked as it arrives, and the pass can be tipped or cut out. | Auto · Report |
| DR-38 | **Seconds left**: with only a few on the clock (under four) the inbounds play goes to a shooter who **shoots at once**, the ball in the air at the buzzer (DR-24); needing three, it goes to the shooter. How clean the look is comes from the defence's read (DR-37). | Auto · Report |

### Rebounds and the break

| ID | Requirement | Check |
| --- | --- | --- |
| DR-25 | **A shot in the air**: the bigs of both sides go to the paint and fight for the inside place, the small forward crashes or not as their team has them do (DC-3), the point guard gets back; a guard of the defending side may leak out up the court. | Auto · Lab |
| DR-26 | **A miss** comes off the rim (or the backboard, DB-33) to a place (long shots come off long); it goes to the player who gets to it with the best of place, height, hops and rebounding. The defence, already inside, wins about seven in ten. **An offensive rebound** at the rim is put straight back up (a marked layup, or covered if nobody is on them); further out it is a new possession with 14 on the shot clock. | Auto · Report |
| DR-47 | **Both sides fight for the rebound.** The offence's bigs go for it as hard as the defence's; the defence's edge for being inside is smaller than it was, so it takes about two in three, not seven in ten. **And a ball can be batted out**: about one miss in eight is knocked out of the scrum off someone's hands and pops out to the perimeter, to whoever is nearest where it goes, of either side, the offence a little more often (its shooters are spaced out there). Theirs, it is a new 14 on the shot clock; the defence's, it goes the other way. Called "Batted out to *Name*". | Auto · Report |
| DR-27 | **The fast break**: off a defensive rebound, a steal or a pass cut out, a carrier with no defender between them and the basket runs it, and one who sees a teammate clear ahead throws it to them: it ends at the rim, in a dunk for one who can. Getting back is by speed, wind and where each player was. | Auto · Report |
| DR-28 | A missed last free throw is rebounded as any miss, the defence with the inside places. | Auto |

### Fouls and free throws

| ID | Requirement | Check |
| --- | --- | --- |
| DR-29 | **Fouls come at random on a mark or a shot**, more from a tired defender: a small chance on every faceoff, and on a shot **by where it is taken**: the biggest at the rim (the bodies come together), less on a close shot, **rare on a jump shot from outside**: a mid-range shot about one in forty, a **three about one in a hundred**, so a three fouled and its three free throws come under once a match, both sides together. A fouled jump shot is a defender closing out too far (landing on the shooter, a hand on the arm). Nobody chooses to foul. | Auto · Report (fouled shots by range) |
| DR-30 | **A foul on a shot**: the shot still goes up, but through the contact it is a hard basket to make, at a sixth of its usual chance. **Made**: the basket counts and the shooter takes **one** free throw. **Missed**, as nearly all are: no basket, and **two free throws** (three if the shot was a three). **A foul on the mark**: the offence throws it in with the shot clock at 14 or what was left if more; from a side's fifth foul in a period, two free throws instead. A charge is the defence's ball and never free throws. | Auto · Report |
| DR-31 | **Fouls are counted by player and by team.** Each player's fouls run all match: a sixth and they are **out of the match**, their backup in for good (or whoever is left on the bench). Each team's fouls run by the period and decide when the mark's fouls become free throws (DR-30). Coaches protect a player in foul trouble by sitting them for later (DP-8). Each free throw is one roll at the shooter's own rate (about 80% across the league; centres less). | Auto · Report |

### Periods and the result

| ID | Requirement | Check |
| --- | --- | --- |
| DR-32 | **Four periods of 15:00.** The match starts with a **tip-off** at the centre circle between the two centres (height and hops); the other periods start with a throw-in, taken in turn. The teams change ends at half time. | Auto |
| DR-33 | **Two speeds of clock.** Everyone always moves at the speed they can run. The game clock runs faster than what is seen: a second and a quarter to a second while the ball is brought up or a break is run, two once it is over halfway (tuner: *Clock speed, bringing it up*, *in the half court*). It runs through play and for the seconds between a basket and the throw-in (except in the last two minutes of the fourth period and of an overtime, when it stops after a basket until the throw-in is touched); it stops on every whistle (a foul, out of bounds, a violation, a timeout) and for free throws. **The shot clock starts when the throw-in is touched.** | Auto |
| DR-34 | Level after four: **overtime** of 5:00, with a tip-off, as often as it takes. No draws, so every ticket settles. | Auto |

### Fairness, the seed and the bet

| ID | Requirement | Check |
| --- | --- | --- |
| DS-1 | The same seed and the same two teams always play the same match (watching and not watching agree). | Auto |
| DS-2 | **Escalating bets** on a team, each a longer price than the one before: **to win**; **to win by 6 or more**; **to win by 12 or more**. The margins are tuned (SB-9). | Auto · Game |
| DS-3 | The match is played, not drawn: when the tickets go on, the match its seed plays is the match. The ladder's prices come from how often each bet lands over sampled matches between the two (forty). A bet that would pay even money or less is not offered, but the plain win always stands. | Auto |
| DS-4 | The odds lean to form and the records, as Globall's and Kickball's do (tuner). **Home court** is in the rules only as far as the tuner puts it there (*The crowd on a visitor's free throw*, 0 as it comes); by default it is the picture's (DB-13). | Auto |
| DS-5 | The odds board: a row for each team, columns Win, By 6, By 12. | Game |
| DS-6 | Every number in Stages 17–18 is in the Gameplay tuner (Build → Tuner → DribbleHoops), each with its hover. | Auto (hovers) |
| DS-7 | Matches score like basketball. The report prints, a match: points and possessions a side; shots and makes by range and by look; **the shot clock at the shot** (how many go up with 10 or more, 5 to 9, 4 or fewer); dunks, layups, threes, threes off a step back; bank shots; free throws; **fouled shots by range**; baskets through a foul; rebounds at each end; assists, steals, blocks, tipped passes; turnovers by kind; fouls by kind, players sat for foul trouble and fouled out; fast-break points and points in the paint; each play called and how often it ends in a shot and a basket; each pick-up point; timeouts, what the inbounds plays got, shots at the buzzer; points by position, starters against bench; the winning margin (for the ladder), overtime, and how often the home side wins. The rules are tuned from it. | Report |

## Stage 19 — The broadcast

### Cameras

The court is a place in three dimensions (`js/ui/fieldcam.js`) and every camera is a spot in the building looking at
it; everyone on it is an athlete (TV-12) at their own height, turned as that camera sees them.

| Camera | Where | Takes |
| --- | --- | --- |
| **Centre court** | High on the near side, opposite the benches and the announcers | The match: tracks the ball end to end, tighter on a set offence (half the court in the picture), wider through the middle |
| **Baseline** (one each end) | Low on the floor beside the basket support | A block or a charge again |
| **Basket** (one each end) | Over the top of the backboard, looking down past the rim | A jump shot from inside the arc again: the ball coming at it and dropping through |
| **Following the player** | Close, from above the near side, on one player | The replay of a drive, a dunk, a layup or a steal |
| **Following the ball** | Close on the ball | A three again |
| **From the floor** (one each end) | On the floor just off the near sideline, looking up at the rim | A basket at the rim again: the bodies going up together |
| **Under the net** (one each end) | On the floor under the rim, looking straight up through the net | A jump shot dropping through |
| **The long lens** | From the top of the near stand, tight on the rim | Any basket again |
| **Off the hand** | Behind the shooter, following the ball from the hand to the rim | A jump shot again |
| **Bench** | On the court in front of a bench | A timeout's huddle, a change, the break between periods |

| ID | Requirement | Check |
| --- | --- | --- |
| DB-1 | **The centre-court camera** is the match's default, and it **follows the ball loosely**: where it looks along the court trails the ball (where the ball has been over the last second and a bit, averaged) and has **give either side**: the ball can be nine feet off the middle of the picture before the camera is pulled along with it. So a pass does not move the picture, and a run up the floor does. It is no further out than it needs to be: on a set offence the ten players are about **16 to 24 pixels tall** (the athlete reads from 14, TV-12), through the middle 12 to 16; the ball always drawn, its shadow under it in the air. It is aimed a little low, for the score bar along the bottom (DB-21). Nobody is a blob. | Lab |
| DB-2 | Seen across the court from it: the far sideline with the **home bench**, the **announcers' table** at halfway (the two announcers facing us), the **visitors' bench**, each coach on their feet in front of their bench, and the crowd rising behind them; a basket at each end with its support, its net and the shot clock above the backboard; **the near stand's front rows along the bottom of the picture**, backs to us, sliding as the camera pans and up for a home moment. | Lab |
| DB-3 | **Live play is centre court's.** The camera does not leave it for a shot, a break or a buzzer, **nor for free throws**, which are seen from the same place as play is. The close cameras are for the benches (a timeout, a change, the break between periods), a coach with the ball dead, and replays (DB-4, DB-47). | Auto (every beat of play, and every free throw, is on centre court) · Lab |
| DB-4 | **Replays in the transition**: after a basket, while the ball is thrown in and brought up, the director shows it again, marked Replay, from a **close camera**, and not always the same one. A basket at the rim: following the player, from the floor to the side, or the long lens. A jump shot: following the ball, from behind the shooter off the hand, over the backboard, under the net, the long lens, or from the floor. Which is by the moment, so the same basket is always shown the same way; the cameras at the rim only come in once the ball is on its way. So do great defensive plays (a block, a steal, a charge taken, a pass cut out) and a basket through a foul, at the next break in play. **Only if there is time**: the replay runs over the referee bringing the ball out, the throw-in and the walk up (four and a half seconds at most) and never over a faceoff, so against a full-court press there is none. The score bar stays live under it. Nobody stood right against a lens is drawn. | Auto (never over a faceoff, not against a press) · Lab |
| DB-47 | **Cuts ride on the game** (BC-31). A cut to a coach after a ball out of bounds, to the bench for a change, and a great defensive play shown again are cameras over the beats of the game that follow them with the ball dead (the ball fetched and thrown in, the walk to the line, the bench at a timeout or a break), the game going on under them; never a beat of their own that stops it, and never over a free throw or play (which ends them). Out of a huddle with no commercial between, the players walk back out from the benches to their places, seen. | Auto |
| DB-5 | On the close cameras everyone is an athlete in full kit with their animal head (45 pixels tall and up), drawn from whatever side the camera sees them (TV-12, heads in the round). | Auto (every camera draws) · Lab |

### The actors

| ID | Requirement | Check |
| --- | --- | --- |
| DB-6 | **Every player has a body of their own** (DB-23; `js/ui/hooper.js`): **height shows**, a centre a head over a point guard, and so do weight, the length of leg and arm, and where the muscle is. | Auto · Lab |
| DB-7 | **Every verb reads**: the dribble, the protected dribble under a mark (turned away, an arm out), the juke, the drive, the pass and the catch, the ball held over the head to throw it in, the jump shot (the ball brought up, let go, the hand left hanging), the layup, the dunk, the screen and the charge taken (feet set, arms in, and the fall back from it); the defender's slide, the reach, hands up, the jump straight up; the jump for a rebound and for the tip. | Lab |
| DB-8 | **The ball and the basket**: every shot goes up in an arc and comes down into the basket from above (DB-32); in, it drops through the net and the net kicks (DB-34); out, it comes off the rim or the glass to where the rebound will be (DR-26); a block sends it back the way it came, from where it was blocked, low (DR-45); a pass is flatter the shorter it is. **The net** is a mesh hung from the rim (diamonds of cord, a hem at the bottom; simpler when it is small in the picture): a ball going through is **inside it**, the far half of the net behind the ball and the near half in front. **A body between the camera and the ball hides the ball**, however high the ball is. | Lab |
| DB-9 | **Nobody is moved faster than they can run.** Play is shown as long as it takes: every beat lasts what its event took, and everyone crosses the floor at their own speed from where they stood to where they stand (the run back after a basket, and the walk to the line for free throws, included). Where everyone has to be somewhere else at once (out of a huddle, after a break), it happens across a cut. A throw-in from the sideline waits for the thrower to walk to the line. **A carrier with nobody on them faces the way they are going**: the side-on, protected dribble is only for one who is stood with a marker on them. | Auto (no player over their top speed in any beat of play) · Lab |
| DB-10 | **The referee**, in stripes, follows the ball down the near sideline and **jogs with the play**: on the rig's run, knees up and arms swinging, at the pace it takes to stay with the ball, a walk when play is slow. **He has a place on the floor like everyone else and is never moved faster than his own top speed** (15 feet a second, tuner: *Referee's speed*): he never jumps from one place to another while the camera is on him, only across a cut away (a timeout, the break between periods). When a job takes him somewhere (the ball after a basket, the line for free throws), **play waits until he has jogged there**. Off the court he goes by the lanes just off the near sideline and behind the baselines, so he is never in the way of a rebound. He never glides. He turns side on to signal: a basket (an arm straight up; both for a three), a foul (a fist up, the other arm at who did it), a charge (a hand behind the head), a blocking foul (hands on hips), a timeout (a T), the shot clock (a tap on the head), eight seconds (both hands out). He handles the ball after a basket (DB-35) and at free throws (DB-29). A hooper's body in long trousers (DB-28). | Auto (the referee is never over his top speed, and never jumps while the centre-court camera is on him) · Lab |
| DB-11 | **The benches**: the five not playing sit by their coach and are never still: wiping down with a towel, drinking, leaning in; up on their feet for their own side's big plays. In a timeout the five on the court stand round their coach at the bench. **A change**: the one going in kneels at the table end of the bench, then up and out to the line; a slap of hands as they pass; the one coming off to the bench and a towel. | Lab |
| DB-12 | **The coaches** stand, and move with the game: pacing the sideline with the ball, pointing, arms out at a foul against them, fists up for their side's big moment, hands on head at the other's, down on one knee in the middle of a huddle. | Lab |
| DB-13 | **The crowd is the home side's**, and it is **small**: nobody in it is bigger than the people on the benches in front of them, the rows do not line up, some seats are empty, and nobody sits quite in the middle of theirs, so no pattern shows. A camera up in one stand looks across at the other, never at the heads round it. It is up for a home basket (most for a dunk, a three, a block or a steal); it **jeers** a visitors' big basket and a foul called against the home side (arms out, rocking); behind the basket it **waves** an arm to put off a visitor's free throw and holds still for a home one. (The gestures, and how uneven a stand is, are the crowd's in `js/ui/fieldcam.js`, any sport's to use.) | Lab |
| DB-14 | **The announcers** (two, any of the twelve animals, drawn each match) at their table across the court; close at the desk at half time. Everyone has an animal head, part of the body; nobody is ever still. | Auto (cast) · Lab |

### The match, start to finish

| ID | Requirement | Check |
| --- | --- | --- |
| DB-15 | Before a bet, the set shows the studio show, round and round: highlights from around the league (marked Highlights, Replay, from the close cameras), the announcers at the desk with the court behind them, a commercial break. A bet cuts to the match, which opens on its commercials. | Auto (order) · Lab · Game |
| DB-16 | **A highlight** is a dunk, a three, a block, a basket through a foul, or a shot at the buzzer: from the move before it through the shot. | Auto |
| DB-17 | **Pre-match**: a commercial break; the two teams named with their records and form; **the introductions** (DB-37); the anthem; a commercial; the tip-off. | Auto (order) · Lab |
| DB-37 | **The introductions.** **The visitors first, during their shootaround** at the end they start attacking: all ten with a ball, each shooting from their own spot and the ball coming back to them off the floor, while their starters are introduced one at a time (about three and a half seconds each), the one named stood at the free-throw line. **Each has a card**: a head shot in the side's shirt, the number and the name, the position and the side, the season per game (FG%, 3P%, PTS, AST, STL, REB, BLK, in that order; a number the player hardly has, a centre's threes or a guard's blocks, is left off), and their record and points a game against tonight's side. Then **they clear the floor** to their bench, ball under the arm, and a commercial. **The home side in the dark**: the lights go out, two beams sweep the stands, and each starter in turn (about five and a half seconds each) **runs out of the home tunnel** at the far corner, down between two lines of their teammates from the bench, **slapping hands with each** as they pass (each one jumping after), seen from down on the floor beside them with the name along the bottom; then the cut to centre court and out into the spotlight, where their card comes up, the ones already out cheering along the line. **The crowd goes nuts for every one**: on its feet, and flashes going off all over the stands. **The anthem** with both benches on their feet in a line in front of their seats; a commercial; the tip-off. A season is what a player did before the House started keeping count (worked out from their numbers and their team's record then, as the records are) and every game since, yours and the league's; the head to head the same. The pregame show leaves out its own anthem for DribbleHoops. | Auto (order, the cards) · Lab |
| DB-38 | **Hooks under the basket, taken where they stand.** A close shot within ten feet of the rim (tuner: *Hook shots inside*) goes up as a **hook**: side on to the rim, the ball carried up on one hand over the head and let go high, the other arm holding the defender off, a higher arc than a jumper (five feet over the rim). It changes how the shot looks, not how often it goes in. A close shot further out in the lane is a short jumper. **Nobody is moved while their shot is in the air**: the shooter goes up and lands where they stood, and only then follows the shot or gets back. Before, the shooter carried on toward their spot during the flight, and the picture slid them backwards through the jumper. | Auto · Lab |
| DB-39 | **The ball looks like a basketball, and spins.** Two tones, lit from above and in its own shade below, with its seams: the two great circles round it and the two curved ones, drawn on the ball as the camera sees it. **Off the hand it spins the way it is going**: a shot, a free throw or a pass with **backspin** (the top turning back toward whoever let it go, about two turns a second); a loose ball, a rebound, a tip or one batted out **rolling forward** at its speed over its radius (at most four turns a second). The axis is level and square to the ball's path, worked out from where the ball was a moment before. Held, it lies still in the hands. Small in the picture the seams are a pixel or two; on the close cameras they read in full. | Auto (the spin's direction) · Lab |
| DB-40 | **Shadows from the arena's lights.** No sun indoors: four banks of lights hang high over the floor, one over each quarter of it. Every body on the floor throws **a streak away from each bank**: four short faint ones radiating from the feet, longer the further the bank, thinning as they go. The light is set back after each picture, so the other sports' sun is untouched. | Auto (four shadows, the light put back) · Lab |
| DB-41 | **A shiny floor, faked cheaply in one pass with the shadows.** Shadows and reflection are one effect: one pass over the bodies on the floor marks the four shadow streaks and a mirrored smear under the feet (as wide as the body, solid near the feet, then alternate rows, gone a little past the knees; lower by as much as a body is in the air) onto one map of the floor, then darkens each marked pixel once: a step, two where marks overlap, never more. A body's own streaks crossing count once. Nothing is drawn twice, and nothing lands off the floor's outline (never on the stands or the benches). The banks shine back as soft lighter pools where the camera sees them. A frame costs about 10% more than with no floor effect at all, and about 20% less than the separate shadows and re-drawn reflection it replaced. | Lab |
| DB-18 | **Between periods**: the buzzer, the benches; one ad after the first and third periods; at half time the announcers at their desk, the half's numbers (the score, each side's top scorer) and a break of three ads; a break before any overtime. **A timeout** is the huddle and one ad; in the last minute of the match there is no ad: the picture stays in the building, on both huddles. No ad twice running. | Auto |
| DB-19 | The end: the buzzer, the winners together and jumping, the result with each side's top scorer. | Auto (order) · Lab |
| DB-20 | **Play is seen at its own speed; only the clock is quick** (DR-33). A match runs some 46 minutes on screen with its breaks (the referee bringing the ball out after every basket added about three). Nobody has to watch it all: play a table and the ticket settles after it. A match settled while you were away picks up, when you come back, in its last minute. The length is what the show comes to, **not a requirement** (docs/SPORTS-TV.md): it can run as long as a real broadcast of the sport. | Auto · Game |

### On screen

| ID | Requirement | Check |
| --- | --- | --- |
| DB-21 | **The score bar is along the bottom**: the two teams by three-letter code and their points, **the visitors on the left and the home side on the right, the same all game** (as a basketball broadcast has them: they do not swap at half time when the teams change ends; the side with the ball brighter); the period and the game clock (tenths in the last minute); each side's fouls this period as marks, lit once it is giving up free throws, and its timeouts left; the **shot clock**, flashing under five. The call is in a strip over the bar. LIVE or REPLAY in the top corner. | Auto · Lab |
| DB-22 | **The announcers call what players do, never a team's play.** A play's name ("Give and go", "The triangle", "Screen", "The wing") is never called, and nothing is called when a play is called; what is called is a player's action as it happens, because of the play or not. Calls under it: "*Name* scores", "*Name* for three!", "*Name* steps back: three!", "*Name* lays it in", "*Name* off the glass", "*Name* puts it back", "*Name* slams it!", "*Name* misses", "Blocked by *Name*!", "Stolen by *Name*", "Tipped by *Name*", "Cut out by *Name*", "Rebound: *Name*", "Offensive rebound: *Name*", "*Name* on the break", "*Name* sets the screen", "*Name* cuts to the rim", "*Name* gets it back" (the give and go's return pass), "*Name* comes round the baseline", "*Name* cuts along the baseline", "*Name* spins past *Name*", "*Name* crosses over", "*Name* drives", "Charge on *Name*", "Foul on *Name*: 2 shots", "And it counts! *Name*, one shot", "*Name* sits with fouls: *Name* in", "*Name* has fouled out", "*Name* makes it", "Shot clock", "Eight seconds", "*COD* press full court", "Over the press", "Timeout *COD*", "*COD* to throw it in, 3.2 left", "*Name* in for *Name*", "*COD* on a 10-0 run", "At the buzzer! *Name*", "End of the first", "Half time", "Overtime", "Full time". | Auto (messages; no play's name in any call) · Lab |
| DB-23 | **The hooper's body.** Each player's is made from their own numbers. **Height** is theirs. **Weight** is by position (guards light, bigs heavy), by what they do (a rebounder heavier, a quick one lighter) and their own; the taller, the slimmer for their height. **Legs**: the taller, the more of the height is leg; hops put muscle on them. **Arms**: a wingspan of about 1.06 of their height (1.01 to 1.11), longer on rebounders and good hands, and bigger hands with it. **The upper body** is fuller on the heavy and the rebounders. **The head** is the same size on everyone, so it is small on a seven-footer. About one in seven is **left handed** and does everything the other way round. Singlets, long shorts toward the knee, short socks. No two bodies are alike. | Auto · Lab (`model hoopers`) |
| DB-24 | **The hooper's rig.** A pose is in three dimensions from the start: where the hips are, how the trunk leans, bends and twists, where each foot and hand goes (forward, up, out to its side), where each elbow points. Feet are placed in leg lengths and hands in arm lengths, so every body makes the same move at its own size. No bone changes length; knees and elbows fold one way and never past straight; no foot or hand goes through the floor; the head stays up over a trunk that leans. What Globall's athlete had solved is reused, not copied: the two-bone limb, the muscle, the light and the outline (`js/ui/athlete.js`, which now takes long shorts, short socks and a head size as parameters). | Auto · Lab |
| DB-25 | **The moves are basketball's**, blended between keyed poses, not two drawings swapped. **The jump shot**: the catch, the dip (knees to about 105°, the ball at the waist), the lift, the set point (the ball over the forehead, the elbow folded under it, the other hand on its side), let go with the arm at about 55° **on the way up, not at the top**, the hand left hanging, the landing. **The free throw**: the same with the feet down. **The layup**: the gather off the last dribble, the plant, the knee driven up, the ball laid up off one hand. **The dunk**: the ball cocked back, thrown down, a moment hanging; the jump is as high as that player needs to get a hand over the rim. **The dribble**: one bounce to two steps on the run, the hand going down with the ball; under a mark, side on, the near arm a bar and the ball low on the far hand. **The dribble gone**: the ball in both hands at the hip. **Defence**: wide and low, a hand at the ball and a hand in the lane, shuffled without crossing the feet; the reach; a hand up to a shot; both straight up at the rim. **Also**: the chest pass with a step, the throw-in from over the head, the catch, the rebound (up with both hands and down with the ball under the chin), the screen, the charge taken and the sit down from it. **Running** is by speed: a taller player turns their legs over slower and strides longer. | Auto · Lab |
| DB-26 | **The ball is where the hands are.** While a player has it, it is drawn in their hands as the move has them (between both, on the shooting hand, on a palm, between the hand and the floor in a dribble). A shot, a pass or a layup leaves from where the hand was at the release, and a rebound arrives in the hands. The referee's hands too (DB-29, DB-35). | Auto · Lab |
| DB-27 | **More of basketball's moves.** **The crossover**: a juke throws the weight one way and then the other, and the ball goes across low in front, off the floor, from one hand to the other. **The bounce pass**: a short pass (under 20 feet) to a player with a defender on them is pushed down at the floor and comes up to them. **The box-out**: with a shot in the air and through the rebound, every defender near the basket who is not going for the ball puts their body on someone, wide and low, arms out and back, facing the rim. **A move comes out of the one before it**: for the first fifth of a second of a beat each player is between the pose the last beat left them in and this beat's, turning from the way they faced to the way they face, so nobody snaps from one move to the next. | Auto · Lab |
| DB-28 | **Everyone in the building is a hooper.** The bench (sat, wiping down, drinking, leaning in, up with both fists), a change of players (on a knee at the table, the slap of hands, the walk on and off), the huddle, the winners at the end, the coaches (pointing, arms out, hands on head, pacing, down in the huddle), the referee and his signals, and the announcers are all on the hooper's rig with moves of their own; those not in kit have the same kind of body in long trousers. The old figure is not used by DribbleHoops any more. | Auto · Lab |
| DB-29 | **Free throws, start to finish, and the referee has the ball.** At the whistle the player with the ball hands or bounces it to the referee (a loose ball: the nearest player picks it up and does), and the referee jogs with it to the baseline beside the basket. Everyone **walks to their places** and is seen doing it (the shooter to the line, the bigs along the lane with the defence inside, the guards back). The referee **bounces the ball out to the shooter**; the shooter catches it, **bounces it a few times**, sets, and shoots; the others stand and watch. **Between free throws the ball goes back to the referee**: one that is made drops through the net and the nearest player in the lane catches it and passes it to him; one that misses (not the last) comes off the rim dead, and the nearest player in the lane goes to get it and passes it to him. Then he bounces it out again. **The last free throw**: made, it is a basket like any other and the referee brings the ball out (DB-35); missed, **it is live** and the lane goes for the rebound (DR-28) while the referee steps back off the baseline and stays out of the play. Each takes about three and a half seconds. | Auto · Lab (`tv-shots dribblehoops ft`) |
| DB-30 | **Defenders do more than slide.** On the ball and stood: **broken down**, low, the arms spread as wide as they go, the feet and hands never still. With the ball coming at them: **giving ground backwards**, low, the arms out, ready to go up. **Closing out** on a shooter: short steps, the weight back, a hand high. Off the ball: a hand in the passing lane. **At the rim the bodies come together**: the defender on the shot closes right up to the shooter and goes up with them into the same space (both arms straight up when set, one hand when late), and the nearest other defender under the basket goes up too, a moment after. | Lab |
| DB-31 | **The bench is not the coach.** At a big moment each of the five on the bench does their own thing in their own time: up and jumping, on their feet with a fist, clapping from the seat, or not moved at all; the coach pumps one fist. No two do the same thing at once. | Lab |
| DB-32 | **Every shot has an arc and drops in from above.** The ball goes up higher than the rim and comes down into it: the top of the arc is above the rim by about 4 feet on a free throw, 4 to 5 on a close or mid-range shot, 5 to 6 on a three and 6 to 7 deep (a layup 1 to 2, off the glass); the ball comes down into the ring at 40 to 60° from flat (a short shot steeper), never flatter than 35°. **It never goes through the rim from the side or from below**, and it is never drawn crossing the ring's front edge: in the last few feet before the basket it is above the rim and falling, and it passes the ring inside it. A miss looks like a miss: off the front of the rim, the back, a side, or the glass, never through the ring and out. On the centre-court picture the ball is seen over the rim before it drops (one or two pixels of daylight between ball and ring at least). | Auto (every shot's path: its top above the rim by the range's height; the entry angle; no crossing of the ring but downward inside it) · Lab |
| DB-33 | **The backboard is used.** The square painted on the glass is what a shot from the side aims at: **a layup from either side** (the ball coming in more than about 15° off straight on) is laid **off the glass**, high on the near side of the square, and drops in; **a close shot from the angle** (between about 30° and 60° off the baseline) is banked about half the time, **a mid-range shot from there** about one in five (more for a player who likes the bank, never from straight on or the top), a **three** almost never. A bank shot is flatter, hits the glass at the top corner of the square nearest the shooter and comes down into the ring. Whether a shot banks is how it goes in, not whether: its chance is the table's (DR-12). Misses use the glass too: a bank that is off comes off the rim, a long jump shot can hit the glass first. | Auto (layups from the side are off the glass; banks only from their angles) · Report (bank shots) · Lab |
| DB-34 | **The net kicks when a ball goes in**, so a basket is seen. The ball pulls the net down and stretches it as it goes through (a dunk pulls it hardest, the rim shaking with it); as the ball leaves the bottom the net **snaps back up and flicks out**, the hem rising above where it hangs, and sways for about half a second before it settles (0.6 seconds in all); on a clean swish (about half of them) it flares the most. On the centre-court picture the kick is big enough to see, and for its first fifth of a second the net is drawn bold (an extra ring of cord at each row, the hem bright). A miss never moves the net like that. | Lab |
| DB-35 | **After every basket the referee brings the ball out.** The ball drops through the net and bounces under the basket; the referee jogs to it and picks it up (if a player of either side reaches it first, they hand it to him), carries it **out of bounds behind that basket's baseline**, and hands it to the **inbounder**: a player of the side scored on, generally the centre or power forward nearest the baseline, who has stepped out there to take it. The inbounder **must throw it in**: they cannot carry it on, and generally it goes to the point guard, who comes back to the baseline to get it; against a press, to whoever is open (DR-39). The referee then jogs back up the near sideline with the play. A made last free throw is a basket like this (DB-29). The game clock runs through it (DR-33); the shot clock starts on the touch. | Auto (after every basket: the referee holds the ball, out of bounds behind that baseline, before the throw-in) · Lab |
| DB-36 | **The juke and the run read, and so does the defender.** **A juke is one of three moves**, by the player and the place: **the crossover** (guards, at the arc and coming up the floor: DB-27); **the spin** (forwards and bigs, and anyone driving into the paint: the back turned to the defender, a full turn round them, the ball pulled round on the far hand); **the quick side step** (a hop to the side on both feet, the ball held through it; shooters near the arc, and into the step back, DR-35). **When it works (dodged) the defender goes the wrong way**: their weight is thrown to the side of the fake, they take a step or lunge that way with a hand reaching where the ball was, and are on the wrong foot for a fifth to a third of a second before they turn to recover; against a handle well over their hands, a stumble or a hand down to the floor. **When it is read (stayed with)** the defender slides the right way, mirrors it and ends chest up to the carrier, who picks up the ball (DR-40). **The run reads by its outcome**: **stripped**, the defender's hand pokes the ball away, the carrier reaches back after it and turns to chase, and the defender scoops it and turns up the floor (or both go for it loose, DR-11); **stopped**, the defender steps across with the feet set and the carrier pulls up into a jump stop, the ball up into both hands, and pivots looking for the pass; **a few feet**, shoulder into chest, the defender pushed back a step and still in front; **by them**, the defender's hips turn open and they chase from behind. | Lab |

## Not built yet

- **Not yet from the fifth build's notes**: a shot that rolls round the rim and in (the rim's wobble), a long miss
  off the glass first, and a call for a player coming off a screen or rolling to the rim.
- **Each player's own reaction time** (DP-9), and a body's lean into a turn: everyone runs straight from where they
  stood to where they stand, at their own speed.
- **A check that the ball is in the main camera's picture** at every moment of play (DB-1 is Lab only).
- **Steals in the highlights** (DB-16): a steal is shown again in the match, not in the studio show.
- **The loop's screens** by the bigs, and the triangle's cuts: the shooter runs the baseline and the ball goes round,
  but the others hold their spots.
- **The coach's board** in the huddle, a towel over the shoulders of a player sat for fouls, the crowd leaving when the
  home side has lost.
- **Moves that are not there yet**: a pump fake, a behind-the-back dribble, a defender running backwards,
  a rebounder fighting through a box-out (the box-out is a pose taken up; nobody is pushed by it).

## Decided

From the brief:

- Two teams of five; five more on the bench; the starting five are the five best; the five traditional positions.
- Advancing the ball and shooting work as Globall's do: a mark stops the carrier, and the outcome is rolled as the mark
  arrives so play flows.
- Carriers juke, pass or run; guards steal, chase or block. Block is hands out against passes and shots; it always tips
  a pass and only sometimes blocks a shot.
- The pass back cannot be cut out but has to wait for a play to be called.
- A shot clock; hold out and the offence takes a bad shot or loses the ball.
- After a basket the other side throws it in and comes up; the defence presses full or half court, and the further back
  it picks up, the closer the shot.
- Open shots are easier than contested ones. Layups and dunks in the paint; dunks on breaks and off jukes or runs in
  the paint for players with the hops or the height.
- Two points, three for a three, one for a free throw. Fouls are random, more with tired players, on a mark or a shot,
  and give free throws, made about 80%. Layups go in more often than that; they and dunks are near certain unless
  fouled. Threes need a clean look or a great shooter.
- Screens free a run if they arrive before a steal while the carrier is still dribbling; plays are called as the side
  sets. Shots go up the closer the player is, open or covered.
- On a shot the defender sets for a charge or jumps to block; not set in time is a foul; straight up is a contest.
- Rebounds matter; bigs in the paint, everyone watching the ball, maybe a break. Defenders who lose their assignments
  give up open passes.
- Players pass to the most reliable pass they see, long if the player is open; longer passes are cut out more.
- Plays: give and go, a player looping key to key, the triangle.
- The setting: lively home crowd, a referee, announcers front row opposite the camera, a bench and coach each side;
  four periods of 15:00 with the clock accelerated; replays of most baskets and great defensive plays in the
  transition if there is time, from close cameras that follow the player and the ball.

From your answers the same day:

- **A basket through a foul counts**, but it is a hard one to make, a very low chance, and then it is one free throw
  only (DR-30).
- **Timeouts are in** (DR-36 to DR-38): coaches call them at high-leverage possessions near the end of halves; the side
  with the ball keeps it and gets an inbounds play the defence tries to cover; with only seconds left it goes to a
  shooter who shoots at once, at the buzzer.
- **A league of new teams** (DC-1).
- **The forced times matter** (DR-21). The full-court press causes chaos but has huge gaps: it cannot defend a pass to
  halfway (DR-39).
- **Fouls are tracked by team and by player**; players with too many are out; coaches bench a player in trouble to
  keep them for later (DR-31, DP-8).
- **A shooter with a good chance at both shots steps back for the three** (DR-35).
- **The camera tracks the ball** (DB-1).

From your notes on the first build:

- **Nobody moves faster than they can run**, and the run back is run (DB-9, DR-33): the picture is no longer the game
  clock speeded up.
- **Live play stays on centre court**; close cameras are for breaks in play and replays (DB-3).
- **What the sports share is its own module, with what differs passed in** (`js/sport/teamgame.js`,
  `js/ui/channels/teamgame.js`; the crowd's gestures in `js/ui/fieldcam.js`), not one sport borrowing another's.
- **The near crowd, the camera over the backboard, the referee's own signals, the kneel and the slap of hands, the
  crowd's jeers and waving** are in (DB-2, DB-4, DB-10, DB-11, DB-13).
- **Small forwards have a play of their own** (the wing's cut) and it is run.
- **Passes are tipped less**: the dribble can be picked up, and a pass to an open player is never tipped (DR-40, DR-1).
- **The full-court press is situational**: a side behind late, not a team's way of playing (DR-39).

From your notes on the second build:

- **More possessions, a longer match**: the clock runs slower (1.25 bringing the ball up, 2 in the half court): about
  96 possessions and 111 points a side, 41 minutes on screen (DR-33).
- **The shot goes up.** The shot clock only runs out on a shot that was knocked down (DR-21). **Blocks are rare**
  (DR-15). **A contested shot is a bad shot** unless a great shooter takes it or the shooter got clear (DR-12).
- **The dribble ends when a move fails and the ball is kept**: the marker set their feet or took the space away. It is
  a rule now, not a chance (DR-40).
- **DribbleHoops' athletes are their own**: new bodies by player, a new rig and basketball's own moves
  (DB-23 to DB-26).

From your notes on the third build:

- **Passing is better than shooting from outside**: outside shots wait for a better pass (DR-43), and the three goes
  in less (34% open, 24% covered, 14% marked).
- **A defender is in the way of a pass or is not**, and one who is not cannot cut it out; the pass back and the pass
  to the side are of that kind and are preferred (DR-41).
- **Moving the ball makes the defence late**, which is what frees the pass to a better shot (DR-42).
- **Everyone is on the new rig**, moves come out of one another, and the crossover, the bounce pass and the box-out
  are in (DB-27, DB-28).

From your notes on the fourth build:

- **The camera has give** either side of the ball (DB-1). **The score bar is along the bottom**, and each side's
  score is on the side of the court it is on (DB-21).
- **Free throws** from the same camera as play: the walk to the line, the ball out from the referee, the dribbles, the
  shot, and the rebound of a missed last one (DB-29).
- **The crowd was the wrong stand.** The centre-court camera sits up in the near stand, and what was drawn along the
  top of the picture was the near stand's crowd, right round the lens, in place of the far one. Fixed, and the crowd
  made small and uneven as well (DB-13).
- **The ball is hidden by a body in front of it**, and is inside the net as it drops through; the net is a mesh that
  moves (DB-8).
- **More close cameras for a basket** (DB-4). **Defenders** break down, give ground, close out and go up at the rim
  with the shooter (DB-30). **The bench** reacts each in their own way (DB-31).
- **A carrier coming up the floor faces forward**, and one met on the move keeps moving (DR-2, DB-9).

From your notes on the fifth build:

- **Too many threes fouled.** A shooting foul on a three is rare in basketball; shot fouls are by range now, most at
  the rim and a three about one in a hundred (DR-29).
- **Shots had no arc and went in through the rim.** Every shot goes up over the rim and drops in from above, at a
  proper angle; nothing crosses the ring from the side (DB-32).
- **The backboard was never used**, and the square read as a target to hit. Layups from the side go off the glass,
  and shots from the angle bank some of the time (DB-33).
- **A juke should look like one**: a spin, a quick side step or a crossover, and the defender going the wrong way.
  A run reads by what came of it: the ball taken and lost, or the carrier stopped and the dribble ended (DB-36).
- **Goaltending**: a shot on its way down, not yet off the rim, is never blocked or tipped (DR-45).
- **The referee never teleports**: he is moved only at his own top speed, and play holds until he has jogged to
  where his job is (DB-10). **He jogs** with the play, **handles the ball at free throws** (the ball back to him between
  shots, a player nearby fetching it; the last one, made, is a basket, missed, he stays out of the rebound; DB-29), and
  **brings the ball out after every basket** behind that baseline and hands it to the inbounder, who must throw it in,
  generally to the point guard (DB-35, DR-22).
- **The net kicks** when a ball goes in, so a basket is seen (DB-34).
- **The announcers call players, not plays** (DB-22).
- **Players were being rushed by the shot clock into bad shots.** Freeing a player up is quicker now: each decision is
  made before the player can act on it, then done at once: the catch goes straight into the shot, the pass or the
  move, and the sizing up and the call of a play are shorter (DR-44, DR-2, DR-4).

From your notes on the scoring after it:

- **With the decisions quicker and time on the clock, the contest is tougher**, most of all on deep shots (DR-46).
- **The offence fights for rebounds**, and balls are batted out to players on the perimeter (DR-47).
- **More misses, more reason to pass to the open player, a little more time to score** (DR-46, DR-43).

From your notes on the introductions:

- **Each home starter runs out of the tunnel through their team for high fives**, the crowd going nuts (DB-37).
- **The visitors at their shootaround, the home side in the dark**, one at a time, each with a card of their season and how they have done against tonight's side; the floor cleared and a commercial between; the anthem with both benches, a commercial and the tip-off (DB-17, DB-37).

From your notes on the hooks and the ball:

- **Close shots under the basket are hooks**, taken where the player stands, and no shooter is slid backwards through a jumper (DB-38).
- **The ball is a basketball**: two tones and its seams, spinning the way it goes, backspin off the hand and rolling when loose (DB-39).

From your notes on the arena:

- **Shadows from several angles**, from the arena's banks of lights (DB-40), and **a reflection in the shiny court** (DB-41).

## Interpretations to confirm

1. **The positions.** Your notes stopped after the point guard. The other four rows of the table are mine.
2. **The two clock speeds** (DR-33) are how the match fits: with everyone at real speed, the run back after a basket
   takes four or five seconds whatever the clock says, so the clock is slow there (1.25) and quicker in the half court
   (2). A side gets about 96 possessions and 111 points, and a match is about 41 minutes on screen.
3. **Why margins were wide**: nothing was snowballing. The second half's margin had no relation to the first's, and
   the spread was exactly what independent possessions give (15.5 points against 15.1 worked out from the
   possessions). Real matches are closer than that because a side ahead eases off, so that is now in (DP-6) and the
   starters sit when 18 ahead in the last period (DP-8): the spread is 13.7, and four matches in ten are won by 12 or
   more where it was five.
4. **What counts as a failed move** (DR-40): a juke that was stayed with, and a run into a reach that did not take
   the ball. A run that gains a few feet against a defender sliding with it is not one: the dribble is kept. A reach
   that reads a run takes the ball about half the time; before, it always did.
5. **Raised hands and passes** (DR-1, DR-41): a pass is tipped only when the marker's hands are up, it has to go past
   them, and the receiver is not open. About 8 a match; cut out, 4.
6. **Shoot is a fourth pick** under a mark, and **call a play the fifth**. **Sizing it up** (DR-2) is mine.
7. **Shooter against defender at the rim** (DR-16): the shooter has a pick too (go through or pull up).
8. **A fouled shot** goes in at a sixth of its usual chance: a little under one basket through a foul a match.
9. **Fouls on the mark** give the ball back, and free throws only from a side's fifth in a period; a player is out on
   their **sixth**.
10. **When a coach sits a player** for fouls, and brings them back (the last three minutes, within ten points).
11. **Sit back** (DR-22) is the other pick-up point to half court. Say if it should go.
12. **What happens after a screen lands** (DR-20): the screener's defender takes the carrier or stays, even chances.
13. **Timeouts**: two a half for each coach; only with the ball, late, and not when ahead by more than two.
14. **The inbounds play** is thrown in from the front court whatever half the ball was in.
15. **The press's window** is the last four minutes of the fourth period or an overtime. Its shape: two on the ball,
    one on the nearest pass, one above their own arc, one on the centre.
16. **Zone** is the 2-3 only, and a team plays man or zone all match.
17. **The wing's cut** is the small forward's play; **the loop** the shooting guard's; every team runs both.
18. **The margins** (DS-2): three matches in four are won by 6 or more and four in ten by 12 or more. Say if they
    should be 10 and 20.
19. **Free throws** are seen from centre court, as play is (DB-29). **The tip-off** is on centre court, as live play is.
20. **Home court** is the picture's by default. One tuner number makes the visitors' free throws worse.
21. **One referee** is drawn. **Team names** are mine: Boardwalk Bank Shots, Neon Jackpots, Marina Aces, Canyon
    Croupiers, Harbor Hi-Los, Velvet Wildcards, Mesa Longshots, Sunset Shufflers, Glacier Double Downs, Copper Kings,
    Lagoon Lucky Sevens, Summit Stackers. Which plays which way is my pick too.
22. **The Book's name for it** was *Dribblehoops*; it is *DribbleHoops* now, on the wall and in the tuner.
23. **The rates of fouled shots by range** (DR-29): a three about one in a hundred, a mid-range shot one in forty, the
    rest at the rim and in the paint. They are my numbers from how the game goes, not looked up; the report will show
    them, to tune against.
24. **Goaltending is never called** (DR-45): it simply does not happen, because blocks are made at the hand or on the
    way up. Say if you want it as a rare called violation instead (the basket counts).
25. **One referee does it all** (DB-35): he follows the play on the near sideline, so after every basket he jogs to
    the ball and out behind the baseline, about 2.6 seconds on average, and the throw-in waits for him. Real games have three; a
    second official under the basket would take the ball out while the first stays on the sideline. Say if you want
    the second.
26. **Who throws it in** after a basket (DB-35): the centre or power forward nearest the baseline, to the point guard.
    **The clocks** through it (DR-33): the game clock runs, as it does in the pro game, except in the last two minutes
    of the fourth and an overtime; the shot clock starts when the throw-in is touched. This costs a few possessions a
    match: with the quicker decisions as well, a side gets about 97 possessions and 122 points.
27. **How quick the decisions are** (DR-44, DR-2, DR-4): sizing up a quarter to half a second, a call half a second,
    nothing on the catch. The aim (about one shot in ten with four or fewer on the shot clock, most with ten or more)
    is mine, not looked up. One more thing works against the shot clock: in the half court the clock runs at twice
    what is seen, so every pause there costs double. If shots are still rushed after this, that number is the next to
    look at.
28. **The juke's three kinds** (DB-36) are chosen by position and place, and only change how it looks: the rule is
    the same juke (DR-1). **The bank** (DB-33) is how a shot goes in, not whether.
29. **"Fast break"** was a team's call; it is now "*Name* on the break" (DB-22).
30. **How much harder a set defence contests** (DR-46): 1.8 times the table's cost from sixteen seconds on the shot
    clock, falling to the table's at six; a three 1.4 times a paint shot's cost, a deep one 1.7. With it scoring is
    back to about 113 a side. Mine, to tune against.
32. **The introductions** (DB-37): the starting five only, about three and a half seconds each; the percent sign is left
    off FG and 3P on the card, as the TV's font has none. A season before the House kept count is worked out from each
    player's numbers, and the head to head from a few games between the sides then, so every card has something from
    the first match on. A number is left off below 1 shot, 0.6 threes, 2 points, 0.8 assists, 0.4 steals, 1 rebound or
    0.3 blocks a game.
33. **Who hooks** (DB-38): everyone, inside ten feet: a big's is the sky hook, a guard's reads as a runner off one hand.
    The post moves' fadeaway and turnaround stay jumpers.
31. **Batted out** (DR-47): one miss in eight, never a free throw. The defence now takes about 65% of rebounds; the
    professional game is nearer 75%, so this leans the way your note asked. Say if it should come back.

## As built: the numbers the report shows

With the tuner's defaults, 300 matches (`npm run report:dribblehoops 300`), both sides together unless said: the fifth
build with the tougher contest and the fight for rebounds (DR-46, DR-47).

- **Scoring**: 113 points a side on 93 possessions (122 on 97 before the tougher contest, 104 on 87 before the fifth
  build); 201 shots a match, 47% made; 29 free throws at 76%; a basket through a foul about once a match.
- **By look**, made: a three 38% open, 23% covered, 7% marked; a deep one 15%, 5%, 1%; a mid-range shot 47%, 31%, 16%;
  a close one 65%, 46%, 21%. Open looks are up (87 a match, from 79) as the ball is passed to them.
- **The shot clock at the shot** (DR-44): 10 or more on it 51%, 5 to 9 35%, 4 or fewer 14%.
- **Rebounds**: the defence takes 65% (62 to 34 a match); about 11 misses a match are batted out to the perimeter.
- **Fouled shots by kind** (DR-29): at the rim 6.8 a match, close 2.7, mid-range 0.3, **threes 0.24**. Fouls 35.
- **By kind**, tried and made: dunks 36 (92%), layups 29 (47%), close 52 (46%), mid-range 25 (33%), threes 54 (27%),
  deep 6 (10%). **Bank shots** (DB-33) 37 a match.
- **After a basket** (DB-35) the referee takes 2.6 seconds on average to get the ball out to the inbounder.
- **Passes**: 644, about three and a half a possession; 5 cut out, 8 tipped; 52 assists. Blocks 4, charges 2.6.
- **By position**, points a match for both sides: point guards 20, shooting guards 45, small forwards 48, power
  forwards 29, centres 61.
- **Late**: 2 timeouts a match; a shot at the buzzer to tie or win in 27% of matches, made 20%; overtime in 5%.
- **The margin**: won by 6 or more 62%, by 12 or more 33%. The home side wins 52%. The Book's calibration was run
  again for these rules.
- **On screen**: 45 minutes (43 to 48).

### How close the scores are

Fewer threes and more passing closed the scores up without anything being done to them directly. Over 300 matches of
mixed pairings the final margin now spreads 12 points (it was 15), against 15 if every possession were independent:
the side ahead easing off (DP-6) pulls matches together. The first half's margin runs slightly against the second's
(a correlation of about minus 0.2), so nothing snowballs. After three periods more than four matches in ten are within
six points, and in one match in five the side behind after three wins. That is a little closer than the professional
game as I remember it (a spread of 13 or 14 points); I have not looked that figure up. Two things would still move it:

1. **Teams nearer each other, or further apart.** That gap is the squads' numbers and the teams' ways of playing.
2. **More or less easing off** by the side ahead (DP-6), which changes how a match feels late: more comebacks, fewer
   blowouts.

What that says is still off: shooting guards and centres still score the most (48 and 51) and point guards the least
(23); layups under a hand go in too seldom to match "almost sure" (56% covered); offensive rebounds are many (29 a
match) because misses are; sitting back is still the worse place to pick the ball up.

## Lines to change in the other docs

- docs/SPORTS-TV.md: DribbleHoops as the sixth sport with its own requirements; TV-12, the basketball build and height
  by player; SB-9, DribbleHoops' two margins among the tuned bet numbers.

## References

- The hooper's body: average measurements by position at the draft combine (height, weight, wingspan, standing reach,
  hand size, vertical jump): point guards 6 ft 1.5 in with a 6 ft 5.75 in wingspan and an 8 ft 1.75 in reach, centres
  6 ft 10 in, 7 ft 3 in and 9 ft 1.75 in; a wingspan of about 1.06 of height and a reach of about 1.33 at every
  position. https://www.draftexpress.com/average-measurements-by-position/all/NBA%2BDraft%2BCombine/all/all
- The jump shot's angles: knees about 104 to 110° and the trunk to thigh about 130 to 137° in the dip, the elbow
  folded to about 60°, the arm let go at about 48 to 55°, the heels about 20 to 25 cm off the floor at the release
  (so the ball goes on the way up). *Differences in Biomechanical Characteristics between Made and Missed Jump Shots
  in Male Basketball Players*, Biomechanics 2(3), 2022. https://mdpi.com/2673-7078/2/3/28
- The moves were keyed from those numbers and from how the forms are coached (the set point, the follow through, the
  defensive stance, the layup's knee drive); they were checked against stills of this build's own drawing, not
  traced from footage.

- The court's real dimensions (94 by 50; the arc at 23 feet 9 inches, 22 in the corners; a 16-foot lane; the rim at 10
  feet), the 24-second shot clock with its reset to 14, the eight-second count, five fouls to the bonus, six to foul
  out, the basket and one free throw for a shot made through a foul, the ball moved up to the front court after a late
  timeout.
- The block and the charge: a defender set before the contact draws the charge; one still moving is the blocking foul.
- Goaltending: a shot may not be touched on its way down toward the basket, above the rim, until it has hit the rim.
- The backboard's square: 24 by 18 inches, its top edge level with the rim's height plus 18 inches, the target for
  shots from the side.
- The triangle offence (the sideline triangle and its two-man weak side) as Tex Winter and Phil Jackson ran it.
- Basketball coverage: the centre-court camera high opposite the benches, the floor-level baseline cameras, replays
  run during the walk up the court.
