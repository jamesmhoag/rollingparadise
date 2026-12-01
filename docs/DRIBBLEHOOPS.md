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
`node tools/tv-shots.mjs dribblehoops court out.png` (also `close`, `hl`).

Where it lives: the rules and the broadcast's beats in `js/sport/dribblehoops.js`, the pictures in
`js/ui/channels/dribblehoops.js`, the teams and players in `js/content/hoopteams.js`, the numbers in
`js/content/tuning.js` (`dribblehoops`), the Book's side in `js/run.js`.

**Built** is the first pass of everything below. What is in the requirements but not on screen yet is listed under
*Not built yet*, and each requirement it touches says so.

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
| DP-3 | **On offence** each player makes for their spot in the set and drifts round it; one whose defender has lost them steps away into the space. Spots fill: nobody stands where a teammate is. | Auto · Lab |
| DP-4 | **On defence, man to man**: each defender stays with their own player, between them and the basket: tight when that player is a pass away from the ball or near the rim, sagged toward the basket and the ball on the far side. The carrier's defender goes to **mark** them. When a carrier beats their mark, the nearest helper steps across to them, and the helper's own player is left to the one who was beaten. **In transition** (the ball won in play, or a press beaten) nobody looks for their own player: the attackers nearest the basket are picked up first, each by the defender nearest to getting in front of them. | Auto |
| DP-5 | **On defence, zone** (2-3): the guards take the top, the forwards the baseline, the centre the middle of the paint; whoever is nearest goes out to the ball as a pass is in the air, a step late to one swung across the court. | Auto · Report |
| DP-6 | **Keeping tabs**: every play, each off-ball defender can lose their player by watching the ball (more when tired, more just after a juke, a blow-by or a pass into the paint). A lost player is open until the defender recovers, a second or so. This is where open shots come from. | Auto · Report |
| DP-7 | **Wind**: every player has a tank of it by their stamina. It drains while they are on the court, faster on a fast break and for a side pressing full court; it comes back on the bench and a little at each break and timeout. A tired player is slower, shoots worse, reads worse, loses their player more and **fouls more**. | Auto · Report |
| DP-8 | **Substitutions**, at a dead ball or a timeout only: the coach takes off a player whose wind is low for their backup, and puts the starter back when they have rested. **Foul trouble**: a player whose fouls are ahead of the match (two in the first period, three by half time, four in the third, five at any time) is sat down and **kept for the end**: they come back for the last minutes of a close match. Starters play most of the match and are on the court at the end of a close one. | Auto (spread) · Report |
| DP-9 | **Nobody moves as one** (GP-7). *As built: players drift round their spots and move by their own speed; a reaction time of each player's own is not in yet.* | Lab |

### The teams

| ID | Requirement | Check |
| --- | --- | --- |
| DC-1 | A league of **twelve new teams**, DribbleHoops' own (`js/content/hoopteams.js`), each with a name, a three-letter code, a uniform (light or dark, a pattern), a squad of ten with names, numbers and positions, a **coach**, and a record (won, lost, points for and against) and form. | Auto |
| DC-2 | Every player and coach is one of the twelve animals (owl, hog, fox, ant, yak, emu, olm, eel, cod, bat, asp, fly); a squad mixes them. Height is the player's, not the animal's. | Auto |
| DC-3 | **Each team plays its own way**, every match, as Globall's clubs keep their formations: its **defence** (man to man or zone), where it likes to **pick the ball up** (DR-22), the plays it leans on (DR-17), how hard it goes for offensive rebounds against getting back, and how early in the shot clock it will take a fair shot. Every way of playing has at least one team. | Auto · Report |
| DC-4 | A match puts up two different teams; the second is **at home**, and the crowd is theirs. A settled match adds to both records, kept in this browser across runs; the record before the match is shown as it stood when the bet went on. | Auto |
| DC-5 | The league: whenever a DribbleHoops match settles, and on every new floor, the other teams play too. Each of those is a match played out in full from a seed: never a result drawn. | Auto |

## Stage 18 — The rules

Everyone has a place on the court and moves by their own speed from one play to the next, so who gets where first (a
defender to the carrier, a screen to the marker, a helper to the rim, the defence back on a break) is decided by where
they stood. On top of that, the contests are picks made at once, as Globall's are.

### Marked: the faceoff

The carrier advances until a defender comes to mark them. A marked carrier **cannot advance**: they turn a shoulder
and their back to the defender, the ball on the far hand, and size it up for a second or two. The faceoff is decided
**as the mark arrives**, so the move starts the moment the hold is over and play never stops for it (GB-20). While the
mark holds, there is another.

The carrier picks **run** (drive past), **juke** (a crossover, a step to the side), **pass** or **shoot**. The marker
picks **steal** (a hand at the ball), **chase** (feet moving, stay in front) or **block** (hands out and up, to take
away the clean look). Each of the marker's picks beats one of the carrier's.

| Carrier ↓ / marker → | Steal | Chase | Block |
| --- | --- | --- | --- |
| **Run** | **Stripped**: the marker has it, or it is knocked loose (DR-11) | Gains a few feet toward the basket; still marked | **By them**: the hands were up, the feet were not. Unmarked, going to the rim |
| **Juke** | **Dodged**: the reach missed; unmarked for a moment, where they stood | **Stayed with**: nothing gained, still marked | **Dodged**: a step to the side; unmarked for a moment |
| **Pass** | The pass goes (DR-7) | The pass goes | **Tipped**: always. A loose ball (DR-11) |
| **Shoot** | An **open** look: the hand went down as the shot went up | A **covered** look: a late hand | A **marked** shot: blocked, or much harder (DR-15) |

| ID | Requirement | Check |
| --- | --- | --- |
| DR-1 | A marked carrier and their marker pick at once, resolved as in the table: steal beats run, chase beats juke, block beats pass and spoils the shot. | Auto |
| DR-2 | The carrier sizes it up with the ball protected (1.4 to 3 seconds of the game clock, less in the back court), then the move: no pause between the hold and what comes of it. | Auto · Lab |
| DR-3 | Run gains ground and (against block) the rim; juke gains no ground but a moment unmarked, enough to shoot or pass from; near the paint a helper may step across (DP-4). | Auto |
| DR-4 | **The fifth pick: call a play** (DR-17). No marker's pick beats it, but it takes about a second with the ball protected, and in that second a marker going for the steal has one go at the ball at a small chance. It is the only way to the **pass back** (DR-18). | Auto · Report |
| DR-5 | The picks lean to the player, the place and the clock, never always the same: point guards pass and call plays, everyone shoots more the nearer the basket and the lower the shot clock; markers put the hands up on shooters and late in the clock, reach more in the back court and on a weak handle, slide more near the paint. A marker reads the carrier a little better than a guess, by hands against handle. | Auto (spread) |
| DR-6 | A **foul on the mark** (DR-29) can come with any faceoff, most with a steal (the reach) and a run (the body). | Auto · Report |

### Unmarked: run, pass or shoot

| ID | Requirement | Check |
| --- | --- | --- |
| DR-7 | **Players pass to the best pass they see**: each teammate is weighed by how open they are, how good a shot they have from where they stand, and how safe the ball is on the way (short is safer; a defender near the line of the pass or near the receiver makes it worse). A clearly open player far away is passed to: the long pass is on. Carriers pass a lot. | Auto · Report |
| DR-8 | **A pass cut out**: the chance rises with the pass's length and with each defender near its line or its receiver. An interception is the defender's ball, going the other way (often a break, DR-27). | Auto |
| DR-9 | An unmarked carrier chooses **run** (toward the basket until a defender comes to mark), **pass** or **shoot**. **Mark or give ground**: while nobody has come, they keep coming, and every foot is a better shot. With no defender between them and the basket, they go. | Auto |
| DR-10 | **Shots go up the closer the player is**, open or covered: a shot is taken when what it is worth on average (its chance times its points) is over what the clock asks, and that falls to nothing as the shot clock runs down. At the rim, always. With 2.2 seconds on either clock, whoever has it shoots. | Auto · Report |
| DR-35 | **Stepping back for three**: a player with the ball, open, within four feet inside the arc, steps back behind the line and takes the three when their three from there is worth more than their two, which for a great shooter it nearly always is and for most bigs never. The step takes a moment; if a defender closes in it the look is covered, not open. | Auto · Report |
| DR-11 | **A loose ball** (tipped, stripped, blocked) goes to the nearest player of either side by a short scramble, or out of bounds: then it is thrown in by the side that did not touch it last. A tipped pass goes out off the defender about half the time. | Auto |

### The shot

How often a shot goes in, by where and how clean the look is, for a middling shooter (the tuner's defaults):

| The shot | Open | Covered | Marked |
| --- | --- | --- | --- |
| **Dunk** (at the rim) | 97% | 95% | 80% |
| **Layup** (at the rim) | 90% | 78% | 60% |
| **Close** (the paint) | 62% | 52% | 42% |
| **Mid-range** | 48% | 41% | 34% |
| **Three** | 38% | 30% | 22% |
| **Deep** | 26% | 20% | 13% |
| **Free throw** | 80% | | |

| ID | Requirement | Check |
| --- | --- | --- |
| DR-12 | A shot goes in by its range and its look, as in the table, moved by the shooter's own shooting from that range, by their wind, and a little down when taken straight off a juke. Layups and dunks are near certain unless fouled or marked; a free throw is about four in five; a three needs a clean look or a great shooter. | Auto · Report |
| DR-13 | **Points**: two for a basket, three from behind the arc, one for a free throw. | Auto |
| DR-14 | **The dunk**: at the rim a player with the hops or the height (hops, and half of every foot over six, over a tuned mark) dunks instead of laying it in when the look is not marked: on a fast break, or off a juke or a run in the paint. | Auto · Report |
| DR-15 | **A shot with a defender set on it**: the defender jumps straight up with a hand to it. By their height and hops against the shooter's it is **blocked** (a loose ball, DR-11) or goes up as a marked shot. A defender still arriving makes it covered, not marked. | Auto |
| DR-16 | **A shot going to the rim, with a defender in the way**: the two pick at once. The shooter picks **go through** (the layup or the dunk) or **pull up** (stop short and float it: a close shot). The defender picks **set** (stop their feet and take the contact) or **jump** (straight up to block). Go through against set: a **charge** if the defender's feet had stopped in time (the defender's ball, no basket); if they were still moving to the spot, a **blocking foul** (DR-30). Go through against jump: a marked shot at the rim, blocked or made harder. Pull up against set: an open close shot. Pull up against jump: a marked close shot. A helper sat back near the paint, or in a zone, is set sooner. | Auto · Report |

### Plays

| Play | What happens | It gets |
| --- | --- | --- |
| **Reset** | The ball goes back to the player behind, usually the point guard at the top | A safe ball and a new start; costs clock |
| **Screen** | A big comes to stand in the marker's way. If it lands while the carrier still has the ball, the carrier **runs** off it, unmarked. The big's own defender then either leaves the big and takes the carrier, or stays with the big (DR-20); the big goes to the rim | A free run for the carrier; a big rolling open |
| **Give and go** | Pass to a teammate, cut hard to the basket, take it back | A layup, if the cutter's defender watched the ball |
| **Loop** | A shooter runs the baseline from one side of the key round to the other and comes out on the far wing | A catch and an open shot, if their defender was caught on the way |
| **Triangle** | The ball goes round three on one side by quick short passes | Every pass is a chance for the receiver's defender to be late: it runs until someone is open |

| ID | Requirement | Check |
| --- | --- | --- |
| DR-17 | The offence **calls plays** from the table to work a player open; each team has the ones it leans on (DC-3). At most two a possession. | Auto · Report |
| DR-18 | **The pass back** is never cut out and no pick beats it, but it is only on offer as a called play's first pass (the reset, or the start of the triangle): it has to wait for the call. | Auto |
| DR-19 | **Called as they set**: the first time the mark arrives in the front court the play can be called without the second it otherwise costs, and its screen has a second's start. | Auto · Report |
| DR-20 | **The screen is a race**: it only frees the carrier if it arrives before the marker has the ball off them. Once it lands, the screener's defender picks: **take the carrier** (the carrier is marked again at once, but by a big they can juke more easily) or **stay with the big** (the carrier runs free until a helper comes). | Auto · Report |

### The clocks and the press

| ID | Requirement | Check |
| --- | --- | --- |
| DR-21 | **The forced times.** **The shot clock**: 24 seconds from taking possession to a shot. If the defence holds that long the offence takes a bad shot or loses the ball: at zero it is the defence's ball, thrown in. An offensive rebound sets it to 14. **Eight seconds** to get the ball over halfway, or it is the defence's ball. Both are counted, shown and called. | Auto · Report |
| DR-22 | **After every basket** the side scored on throws the ball in from under its own basket and comes up the court. The defence picks where to **pick the ball up**: **full court**, **half court** (the carrier walks to halfway unmarked; the defence is set behind it) or **sit back** (pick up at the arc: the paint is full and the rim protected, but the carrier is marked late and nearer the basket). The further back the pick-up, the closer the first shot. A press can only be set at a dead ball. | Auto · Report |
| DR-39 | **The full-court press is chaos, with holes in it.** Two defenders trap the ball, one denies the nearest pass, one sits above their own arc and one stays with the centre: the throw-in can be cut out, the trap reads the carrier better and goes for the steal more, its passes are cut out more, and the eight seconds run. But the middle of the court is empty: **a pass to halfway is open**. A press beaten that way is in transition (DP-4), its trappers behind the ball. It costs the pressing side the most wind. | Auto · Report |
| DR-23 | The coach picks by the team's habit (DC-3), the score and the clock (behind late: full court more), and the side's wind. | Auto (spread) |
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
| DR-26 | **A miss** comes off the rim to a place (long shots come off long); it goes to the player who gets to it with the best of place, height, hops and rebounding. The defence, already inside, wins about seven in ten. **An offensive rebound** at the rim is put straight back up (a marked layup, or covered if nobody is on them); further out it is a new possession with 14 on the shot clock. | Auto · Report |
| DR-27 | **The fast break**: off a defensive rebound, a steal or a pass cut out, a carrier with no defender between them and the basket runs it, and one who sees a teammate clear ahead throws it to them: it ends at the rim, in a dunk for one who can. Getting back is by speed, wind and where each player was. | Auto · Report |
| DR-28 | A missed last free throw is rebounded as any miss, the defence with the inside places. | Auto |

### Fouls and free throws

| ID | Requirement | Check |
| --- | --- | --- |
| DR-29 | **Fouls come at random on a mark or a shot**, more from a tired defender: a small chance on every faceoff, a bigger one on a marked shot, the biggest at the rim. Nobody chooses to foul. | Auto · Report |
| DR-30 | **A foul on a shot**: the shot still goes up, but through the contact it is a hard basket to make, at a sixth of its usual chance. **Made**: the basket counts and the shooter takes **one** free throw. **Missed**, as nearly all are: no basket, and **two free throws** (three if the shot was a three). **A foul on the mark**: the offence throws it in with the shot clock at 14 or what was left if more; from a side's fifth foul in a period, two free throws instead. A charge is the defence's ball and never free throws. | Auto · Report |
| DR-31 | **Fouls are counted by player and by team.** Each player's fouls run all match: a sixth and they are **out of the match**, their backup in for good (or whoever is left on the bench). Each team's fouls run by the period and decide when the mark's fouls become free throws (DR-30). Coaches protect a player in foul trouble by sitting them for later (DP-8). Each free throw is one roll at the shooter's own rate (about 80% across the league; centres less). | Auto · Report |

### Periods and the result

| ID | Requirement | Check |
| --- | --- | --- |
| DR-32 | **Four periods of 15:00.** The match starts with a **tip-off** at the centre circle between the two centres (height and hops); the other periods start with a throw-in, taken in turn. The teams change ends at half time. | Auto |
| DR-33 | The game clock runs through play and for the seconds between a basket and the throw-in; it stops on every whistle (a foul, out of bounds, a violation, a timeout) and for free throws. | Auto |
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
| DS-7 | Matches score like basketball. The report prints, a match: points and possessions a side; shots and makes by range and by look; dunks, layups, threes, threes off a step back; free throws; baskets through a foul; rebounds at each end; assists, steals, blocks, tipped passes; turnovers by kind; fouls by kind, players sat for foul trouble and fouled out; fast-break points and points in the paint; each play called and how often it ends in a shot and a basket; each pick-up point; timeouts, what the inbounds plays got, shots at the buzzer; points by position, starters against bench; the winning margin (for the ladder), overtime, and how often the home side wins. The rules are tuned from it. | Report |

## Stage 19 — The broadcast

### Cameras

The court is a place in three dimensions (`js/ui/fieldcam.js`) and every camera is a spot in the building looking at
it; everyone on it is an athlete (TV-12) at their own height, turned as that camera sees them.

| Camera | Where | Takes |
| --- | --- | --- |
| **Centre court** | High on the near side, opposite the benches and the announcers | The match: tracks the ball end to end, tighter on a set offence (half the court in the picture), wider through the middle |
| **Baseline** (one each end) | Low on the floor beside the basket support | A fast break's finish, live; a block, a charge or a basket again |
| **Following the player** | Close, from above the near side, on one player | The replay of a drive, a dunk, a layup or a steal |
| **Following the ball** | Close on the ball | The last shot of a period, live; a three again |
| **Free throw** | Behind the shooter's shoulder, the basket beyond | Free throws |
| **Tip** | Close on the centre circle | The tip-off |
| **Bench** | On the court in front of a bench | A timeout's huddle, a change, the break between periods |

| ID | Requirement | Check |
| --- | --- | --- |
| DB-1 | **The centre-court camera** is the match's default, and it **tracks the ball**: where it looks along the court eases after the ball (the ball's place a moment back, now and a moment on, averaged), so a pass or a shot is followed without the picture snapping. It is no further out than it needs to be: on a set offence the ten players are about **16 to 24 pixels tall** (the athlete reads from 14, TV-12), through the middle 12 to 16; the ball always drawn, its shadow under it in the air. Nobody is a blob. | Lab |
| DB-2 | Seen across the court from it: the far sideline with the **home bench**, the **announcers' table** at halfway (the two announcers facing us), the **visitors' bench**, each coach on their feet in front of their bench, and the crowd rising behind them; a basket at each end with its support, its net and the shot clock above the backboard. | Lab |
| DB-3 | **Live cuts are timed by the action** (cameras and cuts, FB-26): the director is on the baseline camera from the run before a fast break's finish and holds it two seconds; it takes the last shot of a period on the camera that follows the ball. The tip-off, free throws and the benches have their own cameras. Everything else stays on centre court. No cut within 2 seconds of the last in live play. | Auto (shot log) · Lab |
| DB-4 | **Replays in the transition**: after a basket, while the ball is thrown in and walked up, the director shows it again, marked Replay, from a **close camera**: following the player for a dunk or a layup; following the ball for a three; the baseline for anything else. So do great defensive plays (a block, a steal, a charge taken, a pass cut out) and a basket through a foul, at the next break in play. **Only if there is time**: the replay runs over the throw-in and the walk up and never over a faceoff, so against a full-court press there is none. The score bar stays live under it. | Auto (never over a faceoff, not against a press) · Lab |
| DB-5 | On the close cameras everyone is an athlete in full kit with their animal head (45 pixels tall and up), drawn from whatever side the camera sees them (TV-12, heads in the round). | Auto (every camera draws) · Lab |

### The actors

| ID | Requirement | Check |
| --- | --- | --- |
| DB-6 | **The basketball build** (TV-12; `BUILDS.hoops` in `js/ui/athlete.js`): long in the arm and leg, lean, big hands; **height shows**: every player is drawn at their own, a centre a head over a point guard. | Auto (every side draws) · Lab |
| DB-7 | **Every verb reads**: the dribble, the protected dribble under a mark (turned away, an arm out), the juke, the drive, the pass and the catch, the ball held over the head to throw it in, the jump shot (the ball brought up, let go, the hand left hanging), the layup, the dunk, the screen and the charge taken (feet set, arms in, and the fall back from it); the defender's slide, the reach, hands up, the jump straight up; the jump for a rebound and for the tip. | Lab |
| DB-8 | **The ball and the basket**: a shot's arc is higher the further out it is hit; in, it drops through and the net kicks; out, it comes off the rim to where the rebound will be (DR-26); a block sends it back the way it came; a pass is flatter the shorter it is. | Lab |
| DB-9 | **The game flows** (GB-20): everyone moves through every beat from where they stood to where they stand; the faceoff's move starts as its hold ends (DR-2). | Lab |
| DB-10 | **The referee**, in stripes, follows the ball down the near sideline and signals: the toss, a basket (an arm out for two, both up for three), a foul and a charge (an arm up), a blocking foul (arms in), the shot clock, eight seconds, a timeout (arms out), the end of a period. | Lab |
| DB-11 | **The benches**: the five not playing sit by their coach and are never still: wiping down with a towel, drinking, leaning in; up on their feet for their own side's big plays. In a timeout the five on the court stand round their coach at the bench. | Lab |
| DB-12 | **The coaches** stand, and move with the game: pacing the sideline with the ball, pointing, arms out at a foul against them, fists up for their side's big moment, hands on head at the other's, down on one knee in the middle of a huddle. | Lab |
| DB-13 | **The crowd is the home side's.** It is up for a home basket (most for a dunk, a three, a block or a steal); it sits for a visitors' basket and a foul called against the home side. | Lab |
| DB-14 | **The announcers** (two, any of the twelve animals, drawn each match) at their table across the court; close at the desk at half time. Everyone has an animal head, part of the body; nobody is ever still. | Auto (cast) · Lab |

### The match, start to finish

| ID | Requirement | Check |
| --- | --- | --- |
| DB-15 | Before a bet, the set shows the studio show, round and round: highlights from around the league (marked Highlights, Replay, from the close cameras), the announcers at the desk with the court behind them, a commercial break. A bet cuts to the match, which opens on its commercials. | Auto (order) · Lab · Game |
| DB-16 | **A highlight** is a dunk, a three, a block, a basket through a foul, or a shot at the buzzer: from the move before it through the shot. | Auto |
| DB-17 | **Pre-match**: a commercial break; the two teams introduced with their records and form; each starting five on a card, the home side's last with the crowd up; the tip-off. | Auto (order) · Lab |
| DB-18 | **Between periods**: the buzzer, the benches; one ad after the first and third periods; at half time the announcers at their desk, the half's numbers (the score, each side's top scorer) and a break of three ads; a break before any overtime. **A timeout** is the huddle and one ad; in the last minute of the match there is no ad: the picture stays in the building, on both huddles. No ad twice running. | Auto |
| DB-19 | The end: the buzzer, the winners together and jumping, the result with each side's top scorer. | Auto (order) · Lab |
| DB-20 | **The clock is the picture's speed**: play is shown at three seconds of the game clock to a second on screen (tuner: *Clock speed*), with the shot clock; free throws, whistles and throw-ins from the sideline take their own time. A match runs some 30 minutes on screen with its breaks. Nobody has to watch it all: play a table and the ticket settles after it. A match settled while you were away picks up, when you come back, in its last minute. | Auto · Game |

### On screen

| ID | Requirement | Check |
| --- | --- | --- |
| DB-21 | **The score bar**: the two teams by three-letter code and their points (the side with the ball brighter); the period and the game clock (tenths in the last minute); each side's fouls this period as marks, lit once it is giving up free throws, and its timeouts left; the **shot clock**, flashing under five. LIVE or REPLAY in the corner. | Auto · Lab |
| DB-22 | Calls under it: "*Name* scores", "*Name* for three!", "*Name* steps back: three!", "*Name* lays it in", "*Name* puts it back", "*Name* slams it!", "*Name* misses", "Blocked by *Name*!", "Stolen by *Name*", "Tipped by *Name*", "Cut out by *Name*", "Rebound: *Name*", "Offensive rebound: *Name*", "Fast break", "Screen: *Name*", "Give and go", "*Name* loops round", "The triangle", "Charge on *Name*", "Foul on *Name*: 2 shots", "And it counts! *Name*, one shot", "*Name* sits with fouls: *Name* in", "*Name* has fouled out", "*Name* makes it", "Shot clock", "Eight seconds", "*COD* press full court", "Over the press", "Timeout *COD*", "*COD* to throw it in, 3.2 left", "*Name* in for *Name*", "*COD* on a 10-0 run", "At the buzzer! *Name*", "End of the first", "Half time", "Overtime", "Full time". | Auto (messages) · Lab |

## Not built yet

- **The near crowd's heads** along the bottom of the centre-court picture (DB-2): the floor's dark apron is there.
- **A camera over the backboard** looking out over the rim: the baseline camera has its replays.
- **Signals of the referee's own** (DB-10): they are made with poses the other sports had (an arm up, both up, arms
  out, arms in), not two fingers, a hand behind the head or a T.
- **The substitution's business** (DB-11): the kneel at the table and the slap of hands. A change is one beat on the
  bench with its call, and only some of the changes for wind get one. A towel over the shoulders of a player sat for
  fouls, the coach's board in the huddle, the crouch in the last minute.
- **The crowd's jeer** (DB-13: arms out, thumbs down), the waving behind a visitor's free throw, leaving when the home
  side has lost. It rises and sits.
- **Each player's own reaction time** (DP-9), and a body's lean into a turn: everyone moves in straight lines between
  where they stood and where they stand.
- **A check that the ball is in the main camera's picture** at every moment of play (DB-1 is Lab only).
- **Steals in the highlights** (DB-16): a steal run in for a score is shown again in the match, not in the studio show.
- **The loop's screens** by the bigs, and the triangle's cuts: the shooter runs the baseline and the ball goes round,
  but the others hold their spots.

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

## Interpretations to confirm

1. **The positions.** Your notes stopped after the point guard. The other four rows of the table are mine.
2. **The faceoff table.** Steal beats run, chase beats juke, block beats pass. A run past raised hands gets all the way
   by the marker, which Globall's press never does.
3. **Shoot is a fourth pick** under a mark, and **call a play the fifth**.
4. **Sizing it up** (DR-2) is mine: without a second or two of the ball protected before each move, possessions ran
   seven seconds and matches scored 250 a side. It is where the shot clock goes.
5. **Shooter against defender at the rim** (DR-16): the shooter has a pick too (go through or pull up). Say if the
   defender's choice alone should decide it.
6. **How low "very low" is**: a fouled shot goes in at a sixth of its usual chance: about one basket through a foul a
   match.
7. **Fouls on the mark** give the ball back, and free throws only from a side's fifth in a period; a player is out on
   their **sixth**. Say if every foul should simply be two shots.
8. **When a coach sits a player** for fouls (two in the first period, three by half time, four in the third, five any
   time) and brings them back (the last three minutes, within ten points).
9. **"Drop back" was two things**: the shooter's is **stepping back** (DR-35), and the defence's is **sit back**
   (DR-22). Say if the sit-back defence should go.
10. **What happens after a screen lands** (DR-20): the screener's defender takes the carrier or stays, even chances.
    Say if a landed screen should just be a free run.
11. **Timeouts**: two a half for each coach; only with the ball, late, and not when ahead by more than two. Say if a
    coach should also call one to stop the other side's run.
12. **The inbounds play** is thrown in from the front court whatever half the ball was in.
13. **The press's shape** (DR-39): two on the ball, one on the nearest pass, one above their own arc, one on the
    centre. The small forward at halfway is the open man. With nobody back it gave up a layup nearly every time it was
    beaten (1.2 points a possession against 0.8 for the others); with one back it is about level with them and takes
    the ball about three times in ten against two.
14. **Zone** is the 2-3 only, and a team plays man or zone all match.
15. **The loop** is a shooter running the baseline to the far wing; **the triangle** a run of quick passes on one side.
16. **The clock's speed** (DB-20): I wrote "play at its natural speed, the clock three times as fast". As built the
    picture *is* three times the game clock: a 24-second possession is eight seconds on screen, everyone moving that
    much quicker over the floor (their limbs keep their own time). Slower reads more like basketball and makes a
    longer match: at 2 it is about 42 minutes. *Clock speed* in the tuner.
17. **Length**: about 30 minutes on screen, Kickball's length, not the 25 I gave you.
18. **The margins** (DS-2): three matches in four are won by 6 or more and half by 12 or more, so the ladder's steps
    are shorter prices than Globall's or Kickball's. Say if they should be 10 and 20.
19. **Free throws** are seen from behind the shooter, not head on from under the basket: from there the players along
    the lane filled the picture.
20. **Home court** is the picture's by default. One tuner number makes the visitors' free throws worse.
21. **Replays never cover a faceoff**; against a press that basket is not shown again.
22. **One referee** is drawn. **Team names** are mine: Boardwalk Bank Shots, Neon Jackpots, Marina Aces, Canyon
    Croupiers, Harbor Hi-Los, Velvet Wildcards, Mesa Longshots, Sunset Shufflers, Glacier Double Downs, Copper Kings,
    Lagoon Lucky Sevens, Summit Stackers. Which plays which way is my pick too.
23. **The Book's name for it** was *Dribblehoops*; it is *DribbleHoops* now, on the wall and in the tuner.

## As built: the numbers the report shows

With the tuner's defaults, 300 matches (`npm run report:dribblehoops 300`), both sides together unless said:

- **Scoring**: 115 points a side on 110 possessions; 206 shots a match, 43% made; 41 free throws at 78%; a basket
  through a foul 1.3 times a match.
- **By kind**, tried and made: dunks 15 (90%), layups 29 (47%), close 51 (45%), mid-range 46 (38%), threes 54 (33%),
  deep 10 (24%). 4.5 threes a match come off a step back. 101 points in the paint, 7 on fast breaks.
- **By look**: open 59, covered 91, marked 57. Open, a dunk goes in 99%, a layup 92%, a close shot 63%, a mid-range
  47%, a three 41%; marked, 32%, 29%, 26% and 20%. A marked layup is far under the table's 60% because most of them
  are put-backs and drives that also get blocked.
- **The faceoff**: 341 a match: stripped 21, a few feet 115, by them 39, dodged 44, stayed with 102, fouled 21.
- **Passes**: 541; 11 cut out, 63 tipped. Blocks 11, charges 3.5.
- **Rebounds**: the defence takes 69%.
- **Violations**: the shot clock 0.4 a match, eight seconds 1.5.
- **Fouls**: 39 (21 on the mark, 11 on a shot, 3 blocking, 3.5 charges); a player fouled out in about four matches in
  ten; six changes a match to sit a player in foul trouble. Starters are on the court 71% of the time.
- **Plays** called a match, and how often the shot off them goes in: screen 24 (45%), give and go 25 (49%), triangle
  14 (42%), loop 12 (33%), reset 12.
- **The ways of playing**, over 500 matches of mixed pairings: man-to-man teams win 51%, zone teams 48%; teams that
  like to press full court 44%, half court 52%, sit back 52%. The press is still a little the worse way to play.
- **Late**: 1.9 timeouts a match; the inbounds pass gets there nine times in ten; a shot at the buzzer to tie or win
  in 13% of matches, made 29% of the time; overtime in 3%.
- **The margin**: won by 6 or more 75%, by 12 or more 50%. The home side wins 52%.
- **By position**, points a match for both sides: point guards 45, shooting guards 52, small forwards 13, power
  forwards 26, centres 61.
- **On screen**: 30 minutes (29 to 31).

What that says is still off: small forwards barely score (their spot is a wing three they do not shoot well, and the
plays go to others); overtime is rare and margins are wide (every possession is its own roll, so 110 of them spread a
score further than real ones do); layups under a hand go in too seldom to match "almost sure"; and there are about 60
tipped passes a match, half of which go out off the defender, so play stops for a throw-in more than it should.

## Lines to change in the other docs

- docs/SPORTS-TV.md: DribbleHoops as the sixth sport with its own requirements; TV-12, the basketball build and height
  by player; SB-9, DribbleHoops' two margins among the tuned bet numbers.

## References

- The court's real dimensions (94 by 50; the arc at 23 feet 9 inches, 22 in the corners; a 16-foot lane; the rim at 10
  feet), the 24-second shot clock with its reset to 14, the eight-second count, five fouls to the bonus, six to foul
  out, the basket and one free throw for a shot made through a foul, the ball moved up to the front court after a late
  timeout.
- The block and the charge: a defender set before the contact draws the charge; one still moving is the blocking foul.
- The triangle offence (the sideline triangle and its two-man weak side) as Tex Winter and Phil Jackson ran it.
- Basketball coverage: the centre-court camera high opposite the benches, the floor-level baseline cameras, replays
  run during the walk up the court.
