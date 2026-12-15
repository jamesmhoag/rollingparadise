# Kickball

The Sports Book's **Kickball**: baseball's rules played with the feet and a rolled, bouncy ball. Nine a side, nine
innings, on the same TV as Prize Packing, FastCar and Globall (docs/SPORTS-TV.md; Stage 1 holds for it). Same 160×120
picture, same six tones, same CRT, same low-res pixel style. The heart of it is a faceoff like Packing's: the roller
picks a roll, the kicker picks a kick at the same time, and how well the kicker read it decides what comes off the
foot. After that it is a ball, nine fielders and up to four runners, each with a place on the field, and a lot of small
situations: forces and tags, sac flies, double plays, cut-offs, base coaches sending or holding.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it (`tests/kickball.mjs`);
**Report** means the balance report prints it (`npm run report:kickball`); **Lab** means open `tv.html` (Kickball:
match / Kickball: studio; the list beside the set jumps to any roll, play, relief change or card) and look; **Game**
means play it in the Sports Book.

Where it lives: the rules and the broadcast's beats in `js/sport/kickball.js`, the pictures in
`js/ui/channels/kickball.js`, the teams and players in `js/content/teams.js`, the numbers in `js/content/tuning.js`
(`kickball`), the Book's side in `js/run.js` (the league it shares with Globall's).

| ID | Requirement | Check |
| --- | --- | --- |
| KU-0 | Kickball has its own set on the Book's wall, labelled with the sport and its line; its test card is replaced by the game. | Auto · Game |

## Stage 11 — The field and the teams

### The field

| ID | Requirement | Check |
| --- | --- | --- |
| KF-1 | The field: home plate, first, second and third base on a diamond (60 units a side), the roller's strip in the middle, foul lines out to the fence, the infield dirt and the outfield grass, an outfield fence with its foul poles, the on-deck circle, a coach's box at first and at third, a dugout on each side. Every player and the ball has a place on it. | Auto · Lab |
| KF-2 | Fair ground is between the foul lines. The field is read as **left, centre, right**, and by depth: **infield, shallow outfield, deep outfield, over the fence**. | Auto |
| KF-3 | The plate has **five lines** across it: off the plate inside, **inside, middle, outside**, off the plate outside. The middle three are **the zone**. | Auto |
| KF-4 | **The roller's approach is the situation's** (docs/MATCHUPS.md, `approachOf`): ahead 0-2 they make the kicker chase; three balls behind they attack; a big kicker with first open and a runner in scoring position, late and close, is pitched around; a ground-ball approach with a runner on third. A fast bouncy comes in over the foot: a ball wherever it crosses. | Auto |

### The nine in the field

| Position | Job |
| --- | --- |
| **Roller** | Rolls from the strip; fields what comes back at them; covers first or home when that fielder has the ball |
| **Catcher** | Behind the plate; fields a bunt; takes the throw home and makes the tag |
| **First, second, shortstop, third** | Get to grounders and throw the kicker out; turn the double play; when the ball is past them, go to a base or out as the cut-off |
| **Left, centre, right** | Run down flies and catch them; stop grounders that got through; throw to the cut-off or the base |

| ID | Requirement | Check |
| --- | --- | --- |
| KP-1 | Nine in the field: roller, catcher, four infielders, three outfielders, each at their station before every roll. | Auto |
| KP-2 | On a ball in play whoever can get to it soonest goes for it; the others go where the situation sends them: a fielder to each base a throw is coming to, the shortstop or second baseman out as the cut-off on a ball to the outfield (the other covers second), first and third to their bases. | Auto · Lab |
| KP-3 | Every player has **speed** (running the bases, getting to a ball), an **arm** (how fast a throw travels), **power** (how far a kick carries) and a **kicking foot** (right or left: a right-footer pulls to left field, a left-footer to right). | Auto |

### The order

Nine kickers, in an order set before the match and never changed (a relief roller takes the old roller's place in it).

| Spot | Kicker | How they play it | What they want to do with it |
| --- | --- | --- | --- |
| 1–2 | **Volume kickers**: quick, get on base | Hedge: guess moderate and middle more, so they are rarely more than a step off and nearly always put it in play; then outrun the throw | A hard liner or a grounder, now and then a bunt |
| 3–5 | **Boopers**: swing hard for the fence | Guess fast more and swing through it: more misses, but a square kick carries further and leaves the yard more often | A deep fly, or a liner |
| 6–9 | The rest of the order | Plain kickers; the roller kicks ninth | A grounder or a liner, now and then a bunt |

| ID | Requirement | Check |
| --- | --- | --- |
| KP-4 | The order is fixed for the match and comes round in turn, carrying on from inning to inning; the next kicker waits **on deck**. | Auto |
| KP-5 | The kicking order: volume kickers (1–2) at the top, boopers (3–5) in the middle, and how each spot does is the sim's to say (the report prints on-base and slugging by spot). The check is only that nothing is broken: no spot reaching base under .15 or over .55, nobody kicking a dinger one time in five, the boopers ahead of the top in dingers. | Auto (bounds) · Report |
| KP-6 | **Each side fields its order its own way**: the kicking spots are the same kinds of kicker for everyone (KP-4, the table above), but who plays where is the team's own, within what suits them: the quick kickers (1–2) up the middle (centre field, shortstop, second) or in left; the boopers (3–5) at the corners (first, third, left, right) or catching; the rest wherever is left; the roller ninth. An arm goes with the position. | Auto |

### The teams

| ID | Requirement | Check |
| --- | --- | --- |
| KC-1 | A league of **twenty-four** teams (`js/content/teams.js`; 9 December, was twelve), each a place and its own mascot (no place, code or mascot one of Grid Iron's): Burien Anteaters, Haven Beavers, Royal Lions, Alley Badgers, Lunar Roosters, Molten Flamingos, Felt Tortoises, Satin Squirrels, Polar Penguins, Urban Pandas, Basement Hedgehogs, Jackpot Tigers, Rooftop Armadillos, Midway Toucans, Arcade Octopuses, Lantern Porcupines, Riverboat Otters, Backlot Sloths, Ballroom Hummingbirds, Boulevard Koalas, Orchard Snails, Chrome Dolphins, Gaslight Crabs, Cobble Mammoths. **No mascot is one of the building's twelve animals or a near cousin of one** (8 December: the fox, owl, hog, lamb, goat, ostrich, kiwi and piranha gave way, and the duck for an otter, Grid Iron having its mallards; no canid, pig, bovid, ratite, amphibian like the olm, fish, snake, bat or ant-like insect). **Each mascot three ways** (GT-6f, `js/content/logoart.js`): its body side on (its id), its head side on (`id.side`) and its head face on (`id.front`), from game-icons.net, EmojiOne and Fluent where they have one (some cut round an oval from the body) and otherwise drawn for the game (`tools/mascot-draw.mjs`). Each has a three-letter code, **a mark from the same builder as Grid Iron's** (Build → Logo maker, the league's teams under their own heading; **each club's own emblem, drawn by its own studio** (GT-6j): the club's letter with its animal built into it, as the Bengals cut their B with stripes or the Rams curl a horn off their monogram (`js/content/marksym.js`: the anteater's B runs out into its snout, the beaver's H has its ears, its teeth and its paddle, the tiger's J is cut with stripes, the mammoth's C curls into a tusk, the snail's O is its shell …), in its own face and laid out its own way (alone and outlined, on a badge, in a ring with the place and the name, on a crest with the code on a banner, over the name in script, over the code); the letter is the club's place's as it is now, so a renamed club's emblem follows. The design houses (Grid Iron's nine, and twelve that work a club's letters in: Post & Stamp, Letterman Shop, Monogram House, Signature Swash, Crest & Banner, Lockup Lab, Breakout Studio, Perch & Letter, Pennant Press, Backdrop Type, Sunburst Signs, Wordmark Ltd) are starting points in the Logo maker for any club of either league, and a letter with its animal can be added to any mark there (+ Letter with its animal: the letter, the face, the parts of the animal). **The small versions** (GT-6i): only by hand, layer by layer and size by size, each size ticked when checked. **The studios** (GT-6l): every Kickball club also has a symbol and letters from each of the ten studios, any of which it (or any club in any league) can wear. **The kit** (GT-4d): set in Build → Kit maker (the shirt, its pattern, the name and number on the back and front, the mark on the chest), and the players' shirts are printed now (their number front and back, their kind across the shoulders). **The club's place, name and three letters** can be changed in the Logo maker (CLUB_NAMES): used everywhere at once, the club's record since, this season's games and its players' numbers going with it; shown by its code in the score box and either side of its name on the card before a match), a uniform (light or dark, a pattern), a nine with names, numbers, positions and a kicking order, **two relief rollers**, a manager and two base coaches, and last season's record (a hundred games: won, lost, runs for and against) and form. | Auto |
| KC-2 | Every player, coach and manager is one of the twelve animals; a team mixes them. | Auto |
| KC-3 | A match puts up two different teams; the second is at home (kicks second). A settled match adds to both records, kept in this browser across runs; the record before the match is shown as it stood when the bet went on. | Auto |
| KC-4 | The league (9 December): **a season** of a hundred games a team over twenty weeks of runs, every team playing once every day (twelve games a day, one each), **a round robin** (run.js `roundOf`, the circle: each turn of twenty-three days every team meets every other once, home and away swapped turn to turn; a hundred days is four turns and eight days of a fifth, so every pair meets four or five times and every team is home fifty times; the order of teams drawn from the season's seed), then **three weeks of playoffs** (the best eight by record, 1 v 8, 4 v 5, 2 v 7, 3 v 6, series best of three, then five, then seven, the better seed at home), a champion, and seven weeks off (content/calendar.js). The browser's first run is the season's first day. Each day's first four games are played before you get to the Book; the other eight are the slate, two on each floor's Book; a floor's slate nobody bet on is played as you leave it, a bet one by its broadcast; and any game of an earlier day still unplayed (a floor not visited) is played before anything else as the next day begins, so the table and the bracket are always whole (run.js `catchUp`). Every game is played out in full from a seed: never a result drawn. | Auto |
| KC-5 | **The season's table** (run.js `seasonTable`): each team's record from this season's regular games: won, lost, runs for and against, home and road, its streak and its last ten; best first by winning share, then run difference. The records on the screens (the card before a match, the desk) and the line's table (the bet's hover) are this season's. | Auto |
| KC-6 | **The bracket** (`bracketOf`), once the regular season is played out: each round's series, the games each side has won, the winner, and the champion. | Auto |
| KC-7 | **The annals** (`annals`): when the final is won (or the next season begins) the season goes into the history kept in this browser: its table, its playoffs (every series), its champion and runner-up, and its leaders (hits, dingers, runs kicked in, strikeouts by a roller). The next season starts from nothing: the table at nought and nought, the players' numbers cleared. | Auto |

## Stage 12 — The rules

### The roll and the kick

Every roll, the roller and the kicker pick at the same time.

The **roller** picks a **line** (one of the five, KF-3), a **speed** (**slow, moderate, fast**) and a **delivery**
(**roll, spin, bounce**). The **kicker** picks to **take** it (no kick), or to kick: an **aim** (inside, middle,
outside), a **timing** (slow, moderate, fast), a **guess at the delivery**, and **what they want to do with it**: a
**deep fly**, a **hard liner**, a **grounder** or a **bunt** (by their spot in the order, above).

**The timing and the aim** decide how well it is hit. How far off the kicker was, in steps, on each:

| Timing | What happens |
| --- | --- |
| Right | On time |
| One step early (kicked fast at a moderate, moderate at a slow) | **Ahead**: hooked, **pulled** |
| One step late (kicked moderate at a fast, slow at a moderate) | **Behind**: **pushed** the opposite way |
| Two steps (fast at a slow, slow at a fast) | **Miss** |

| Aim | What happens |
| --- | --- |
| Right | On line |
| One step outside the ball (aimed outside, rolled middle; aimed middle, rolled inside) | **Pulled** |
| One step inside the ball (aimed inside, rolled middle; aimed middle, rolled outside) | **Pushed** |
| Two steps or more (aimed outside, rolled inside; aimed inside, rolled outside) | **Miss** |

Together:

| | Aim right | Aim one off | Aim two off |
| --- | --- | --- | --- |
| **Timing right** | **Square**: a good kick to an empty place in the field | **Off**: pulled or pushed | Miss |
| **Timing one off** | **Off**: pulled or pushed | Both the same way: **hooked hard**, nearly always foul. Opposite ways: they cancel into **weak contact**, a dribbler or a pop-up | Miss |
| **Timing two off** | Miss | Miss | Miss |

**The delivery** decides what kind of kick it is:

| Kicker's guess | The kick |
| --- | --- |
| Right | The one they wanted: a deep fly, a hard liner, a grounder or a bunt |
| Wrong, and it was a **roll** | A **grounder** (it stays down) |
| Wrong, and it was a **bounce** | A **pop-up** (it comes up off the foot); hit square, a blooper over the infield |
| Wrong, and it was a **spin** | A **slice**: a soft liner curling toward the pull side, and the foul line |

Either way the kick is still square, off, hooked or weak by the timing and the aim.

**The speed** of the roll decides how far it goes:

| Rolled | A square kick goes | An off kick goes |
| --- | --- | --- |
| **Slow** | Infield to shallow outfield; never over the fence | Infield |
| **Moderate** | Anywhere to the deep outfield, with a chance of a dinger | Infield to shallow outfield |
| **Fast** | Deep; the best chance of a dinger | Anywhere short of the fence |

| ID | Requirement | Check |
| --- | --- | --- |
| KR-1 | Roller and kicker pick at once: line, speed and delivery against take, or aim, timing, a guess at the delivery and a kick in mind; the contact resolved by steps off as in the tables. | Auto |
| KR-2 | A **square** kick is placed away from the fielders (a fly or a liner where nobody is, a grounder through a gap): mostly a hit. An **off** kick goes to its pull or push side, toward a fielder more often than not, and foul more often the nearer the line it heads: more fouls and fielded balls. | Auto · Report |
| KR-3 | Distance follows the roll's speed as in the table: slow stays in to shallow outfield, moderate reaches the full outfield with a chance of a dinger, fast is where the dingers come from. A booper's fly or liner carries further. | Auto · Report |
| KR-4 | **The delivery**: guessed right, the kick is the one the kicker meant (deep fly, hard liner, grounder or bunt, by their spot in the order); guessed wrong, the roll decides it (roll: a grounder; bounce: a pop-up; spin: a slice). Spin and bounce are harder to control (KR-7) and cost more arm (KR-30). | Auto |
| KR-5 | A kick at a roll off the plate is never square: at best one step off (pulled or pushed), otherwise a miss. | Auto |
| KR-6 | **Take**: a roll in the zone is a **called strike**; a roll off the plate is a **ball**. The umpire calls it. | Auto |
| KR-7 | **Control**: a roll can drift one line from where it was aimed (an outside roll drifts off the plate, a wasted one drifts in), more often when fast, spun or bounced, and as the arm tires. | Auto |
| KR-8 | The picks lean to the situation and the player, never always the same: the roller wastes one more when ahead in the count and comes into the zone on three balls, goes slow more to boopers and with runners in scoring position; the kicker takes more when ahead and kicks more on two strikes; with a runner on third and fewer than two out, more try to lift it (the sac fly). | Auto (spread) |

### The count

| ID | Requirement | Check |
| --- | --- | --- |
| KR-9 | A miss and a called strike are each a strike; **three strikes** and the kicker is out. A **foul** is a strike too, but never the third: on two strikes a kicker can foul them off for as long as they can. | Auto |
| KR-10 | **Four balls** and the kicker takes first base; runners move up only if forced. | Auto |
| KR-11 | A foul kicked in the air and caught is an out. | Auto |

### The ball in play

A ball in play is run a twentieth of a second at a time. The ball, every fielder and every runner has a place, and
moves by its speed. Who gets there first decides it; where it is close, a roll does.

| ID | Requirement | Check |
| --- | --- | --- |
| KR-12 | A kick comes off as a **fly**, a **liner**, a **grounder** or a **bunt** (the kicks meant), or a **pop-up**, a **slice** or a **dribbler** (the ones a roll or weak contact gives), to a place on the field (an angle and a distance). | Auto |
| KR-13 | **Caught in the air** (off the foot, before it bounces), in the infield or the outfield: the kicker is out. Whether it is caught is how long it hangs against how long the nearest fielder needs. | Auto |
| KR-14 | **A ball on the ground**: whoever can cut it off soonest fields it (harder the faster it was kicked and the wider of them it runs), then throws to first, ball against runner. Not cut off in the infield: it is through to the outfield. | Auto |
| KR-15 | **A dinger**: a fair fly or liner over the outfield fence without bouncing scores the kicker and every runner on base. A ball that lands near the fence and bounces over is two bases for everyone. | Auto |
| KR-16 | **Errors**, now and then: a bobble (about a second lost) or a wild throw (every runner takes one more base). | Auto · Report |
| KR-17 | The play ends when the ball is held, nobody is between bases, and no coach sends anyone; then the next kicker is up. | Auto |

### Runners

| ID | Requirement | Check |
| --- | --- | --- |
| KR-18 | Runners **lead off**: a few steps off the base as the ball is rolled. A runner who is not forced edges further while the ball is on the ground. | Auto |
| KR-19 | **Forced**: a runner must go to the next base when the kicker, or a forced runner behind them, is coming to theirs. A forced runner (and the kicker at first) is out when the ball is held on the base ahead of them. A force this close either way is the umpire's call. | Auto |
| KR-20 | **Not forced**: the runner must be **tagged** with the ball, which takes a moment longer. Put the kicker or a runner behind out, and the force is off everyone ahead. | Auto |
| KR-21 | **The double play**: a grounder with a force on, thrown to the lead base and on to first, both in time. With two out the fielder takes the surest out instead. | Auto |
| KR-22 | **A ball in the air**, fewer than two out: runners wait on their bases to tag up. If the catch looks hard they go half-way and keep going if it drops; if it is made they have to get back, and one who went too far is thrown out going back (doubled off). A liner snagged in the infield now and then doubles a runner off too. **With two out** everyone runs on anything kicked. | Auto |
| KR-23 | **The sac fly**: on a fly caught deep enough, a runner tags up and goes; the fielder throws to that base (third, home or second) to get them. | Auto |
| KR-24 | **The base coaches**: for a runner on a base with the next one open, the coach (the first-base coach for the run to second, the third-base coach for third and home) picks **send** or **hold**, by how far the ball is from that base against how fast the runner is, read imperfectly; bolder with two out. They look again whenever the ball changes hands. | Auto |
| KR-25 | **The throw**: the fielder with the ball turns it quickly, and goes for **the out worth most that is sure**: the runner furthest round the ball will beat by a clear margin. With none sure: if a run that would tie the game or put the other side ahead is coming home late in the game, they try for it at the plate and risk it; otherwise the surest out (first, as a rule). So with second in doubt it goes to first; with second sure it goes to second, and on to first for two (KR-21). With two out, the surest: any out ends it. Thrown elsewhere, that runner is safe, and the coaches may send again (a runner going on the throw). Now and then the fielder picks the wrong base. | Auto |
| KR-26 | **The cut-off and the relay**: a long throw from the outfield goes to the cut-off, who relays it to the base where there is a play, or holds it and the runners stop. With no time for that, it goes straight through, a little slower for the distance. | Auto |
| KR-27 | A run scores when a runner reaches home safely. No run scores on a play whose third out is a force, a catch, or the kicker out before first; on a tag, only what crossed before it. | Auto |
| KR-33 | **Rounding the bases**: a runner who is already going on to the next base keeps their speed through the bag and rounds it: out wide of the base path before it, the bag cut on the inside, wide again after. They stay on the dirt, except out of third, where the bend takes them onto the grass a little. | Auto · Lab |
| KR-34 | **Through first, through the plate**: the kicker runs through first base (safe or out) and, if stopping there, comes back to the bag. Nobody stops on home plate: across it and on, then away to the dugout. A runner who is out leaves the field for the dugout. | Auto · Lab |
| KR-35 | **Coming home**: with no throw coming, across at a run; on a dinger (or a ball bounced over), at a trot; with the ball coming in, or on a force, a slide; and if the catcher is already holding the ball and it is not a force, no slide: the runner goes into the catcher to jar the ball loose. It comes loose now and then (tuned, 15%), and then the runner is safe and the run counts; otherwise they are out. | Auto |
| KR-36 | **Slides** are one of two, never on both knees: feet first (one foot out for the base, the other knee up) on a force or ahead of the throw; head first (a hand out for the base) under a tag, and most times a tag is waiting. | Auto · Lab |
| KR-37 | **The ball back**: when a play ends the ball is wherever the play left it. It goes back to the roller by hand: thrown in by whoever holds it, by way of the cut-off if it is deep; carried, if the roller has it. After a dinger or a ball bounced over, a new ball comes by way of the catcher. | Auto |
| KR-38 | **Steals**: the lead runner, with the base ahead open, may go with the roll (second or third, never home): more often the quicker they are, with two out, in a close game. If the roll is not kicked the catcher throws: a **fast roll** of any kind is in the catcher's hands at once and an easy throw-out; a **slow one**, and one **outside**, gives the runner the time, a quick runner above all. Kicked foul, they go back. Kicked fair, they have their head start. Caught for the third out, the same kicker is up first next inning. | Auto · Report |
| KR-39 | **Wild rolls**: a roll that is not kicked now and then gets by the catcher with runners on, and everyone moves up a base (a run from third). Mostly fast rolls off the plate outside, of any delivery. | Auto · Report |
| KR-40 | **Two out**: runners go at the kick on anything (KR-22). | Auto |
| KR-41 | **A hard catch**: see KR-22. Runners who went half-way come back at their own speed; the throw to their base can beat them. | Auto |
| KR-42 | **Arms**: throws are fast and got away quickly. A runner on first does not reach third on a single unless there is an error or the ball is deep: they round second, look, and go back. | Auto |
| KR-43 | **Fielding is being there**: every fielder has their own top speed, to a ball and on the bases, and a catch or a stop is almost wholly a matter of getting there in time. A good fielder (quick, a good arm) makes up a little more with a dive or a leap: now and then a catch only that could reach. | Auto · Report |

### Innings and the result

| ID | Requirement | Check |
| --- | --- | --- |
| KR-28 | **Nine innings**, each team kicking until three are out; the visitors first. The home team does not kick in the ninth if ahead, and wins the moment it goes ahead in the ninth or later. | Auto |
| KR-29 | Level after nine: extra innings until one is ahead at the end of an inning; from the tenth each half starts with a runner on second. | Auto |

### The roller's arm

| ID | Requirement | Check |
| --- | --- | --- |
| KR-30 | Every roll costs the roller **arm**: fast more than moderate more than slow, spin and bounce more than a plain roll. | Auto |
| KR-31 | As the arm goes, kickers get better kicks: control drifts more (KR-7), every read is better (the zone, the line, the speed, the delivery), and a kick one step off is sometimes hit square anyway. | Auto · Report |
| KR-32 | **The relief roller**: the manager may bring one in between kickers, a fresh arm; the old roller is out of the match. Two a team. Manager AI: by the arm left, or the runs just given up on a tiring arm; not on a fixed roll count. | Auto (spread) |

### Fairness, the seed and the bet

| ID | Requirement | Check |
| --- | --- | --- |
| KS-1 | The same seed and the same two teams always play the same match (watching and not watching agree). | Auto |
| KS-2 | **The line, as Grid Iron's** (9 December, BK-25): the board offers each team against the House's line in runs, its guess at the score from this season's table (runs for and against a game, the streak each is on, a quarter of a run for home), hung on the half run and pulled toward even the less the House knows. Both sides at the same plain price; a right pick wins. The game and player props stack onto it as one ticket (a parlay: every price multiplied), two truths and a lie as ever (BK-18). | Auto · Game |
| KS-3 | The match is played, not drawn, and **played at even** (9 December): the sides as their players make them, never at a strength a price asks for (no calibration, no fitted lines: the House's numbers are its guess, not the game's). The same seed and the same two teams play the same match. | Auto |
| KS-4 | *(Withdrawn, 9 December: the odds no longer lean the game; the House's guess is its own, KS-2.)* | — |
| KS-5 | The odds board: each team and its line (the plain win and the margins are kept for the ticket's own reckoning, off the board). | Game |
| KS-6 | Every number in Stages 11–12 is in the Gameplay tuner (Build → Tuner → Kickball). | Auto (hovers) |
| KS-7 | Matches score like a ball game: the report prints runs, hits, walks, strikeouts, fouls, dingers, double plays, sac flies, errors, rolls and relief changes a match, how often it goes to extras, and on-base and slugging by spot in the order; the rules are tuned from it. | Report |

## Stage 13 — The broadcast

### Cameras

| ID | Requirement | Check |
| --- | --- | --- |
| KB-1 | **The roll camera**: every roll is seen from behind the roller, the standard pitch shot (out in centre field, a little to one side, looking in over the roller's shoulder at the kicker, the catcher and the umpire). The roller near and big with their back to us, the plate group smaller beyond, the crowd behind the backstop. The kicker on deck is not in this shot: a new kicker walks in from their dugout's side of the picture, facing the way they walk, and turns to face the roll. | Auto · Lab |
| KB-2 | **The kick camera**: the kick is seen out on the roll camera: the swing, the follow-through and the first strides for first base. Then, the kicker running, cut to high in the stands behind home plate, the whole diamond below, the ball already in the air or on its way to a fielder; it follows the ball and the runners (across a little, and up when the ball is deep). | Auto (order) · Lab |
| KB-3 | **Cutting on a play**: from there the director cuts to a close camera for the moment of the play (two a play at most, KB-31): the outfield for a fly and its catch, a base for a close throw (first, or the plate), the fence for a dinger; and back to high home after. A foul, a miss or a take never leaves the roll camera. | Auto (order) · Lab |
| KB-4 | **Scale for each camera**: on the roll camera actors are big enough for every pose to read (the wind-up, the kick, the umpire's call); from high home they are a few pixels, plain, the two uniforms light and dark, the ball always visible (its shadow under it in the air); the close cameras show players in full uniform with their animal heads, as athletes (docs/SPORTS-TV.md, TV-12: a ball player's build); the replays' cameras (KB-22) show everyone as athletes at a distance. | Lab |
| KB-5 | **The announcers' view**: the two announcers at the desk, the field behind them bright and washed out (the lightest tones only), the players still made out where the situation has them: the fielders at their stations, the runners on their bases, the coaches and the kicker on deck. | Lab |
| KB-6 | No cut within 2 seconds of the last except for the kick; the picture moves smoothly through a play (runners and the ball glide). | Auto · Lab |

### The actors

| ID | Requirement | Check |
| --- | --- | --- |
| KB-7 | **Roll looks**: every roll is a bowler's delivery: steps up the strip with the ball swung back, down low on the front knee to let it go along the ground, and a finish. **The speed** is how quick the approach is; **the line** is where across the strip it is let go; **the delivery** is the finish (a roll: the arm on up, the back leg across behind; a spin: side-arm, the arm across the body and the leg kicked out; a bounce: let go from up high, and a hop). The wait before each roll varies, the roller shifting on the strip. | Auto (spread) · Lab |
| KB-8 | **The ball's roll**: it reads as what it is on the way in: straight along the ground, curving for a spin, hopping for a bounce; slow, moderate and fast take visibly different times; its line across the plate shows. | Auto · Lab |
| KB-9 | **Kicks**: the kicker stands square to the roll, looking out at it, and kicks it out at us: a step in, the other foot planted beside the ball with the kicking leg drawn back and the knee bent and the opposite arm out for balance, the thigh through first and the shin after it, the ball met with the leg all but straight, the leg on through and up across the body with the body lifting off the planted foot, down on the kicking foot and straight into the run. The take (the foot stays down, watches it by); the miss (the same swing through nothing, pulls up); strike three (head down, a kick at the dirt, the walk off toward the dugout); the walk (trots off to first). After a strike or a ball that does not end the turn the kicker steps out of the box. | Lab |
| KB-10 | **The umpire**, behind the catcher in a light shirt: "Kicker up!" (an arm up); the strike call (the punch); strike three (the big one, again and again); ball (stays down; ball four, a point to first); foul (both arms up); and at a base in the close-up, out (the fist) or safe (arms out flat). The call lands a moment after the ball. | Lab |
| KB-11 | **Fielding**, at each camera's scale: from high home the scoop, the jump under a fly, the dive, the throw; close up, under a fly with both hands up, the dive for one nearly down, the stretch for a throw at a base, back to the fence and out of room. | Lab |
| KB-12 | **Runners**: the run, strides flowing one into the next; the slide into a base where there is a play; **through the bag at first** at full speed, safe or out, easing up only beyond it (a runner need not stop on first); out or home, away to their dugout. | Lab |
| KB-13 | **The base coaches** in their boxes signal every send and hold: the windmilled arm for go, both hands up for stop. | Auto (signals) · Lab |
| KB-14 | **The dugouts**: on the field, each side's, its bench up for its own big moments; after a dinger the dugout itself, the side up off the bench and the manager at the rail. **A relief change** is unhurried: the manager walks out to the strip and they have a word; then, from high home, the relief roller jogs in from the bullpen down the line, the roller hands the manager the ball and heads for the dugout, the manager after; an ad; the new roller warming up on the strip. | Auto (order) · Lab |
| KB-15 | **The crowd is the home side's.** It is on its feet for its own side's moments: a big kick (over the fence or not), a double play, a catch, a run, and its own roller going off at a change. It **claps together, in time**, when its own booper is up with runners on and the game tied or there to be won back. It **jeers** the other side's dinger or good play: nobody up, a grumble through the stands. When the visitors are well ahead late it **thins out**, and when they have won it **leaves**. In the **seventh inning** a **wave** goes round the park, seen from the roll camera and from high home. The stands follow the park's shape: the rows run with the curve of the outfield fence, and with the wall down each side. | Lab |
| KB-16 | Everyone has an animal head, of the twelve, drawn as part of the body like Packing's (in profile side on; in the round wherever someone is square to the camera or seen from another side: the roller from behind, the catcher and the umpire head on, the dugout up, the replays' cameras); nobody is ever still (the roller shifting, the kicker on their toes, the kicker on deck); transitions between poses animate in a few low-res frames. | Auto (cast) · Lab |

### The match, start to finish

| ID | Requirement | Check |
| --- | --- | --- |
| KB-17 | Before a bet, the set shows the studio show, round and round, as Packing's: highlights from around the league (dingers, double plays, plays at the plate; marked Highlights, Replay), the announcers at the desk, a commercial break. A bet cuts to the match, which opens on its commercials. | Auto (order) · Lab · Game |
| KB-18 | **Pre-match**: a commercial break; the two teams introduced with their records and form; each kicking order on a card; the home team taking the field; the umpire's "Kicker up!" | Auto (order) · Lab |
| KB-19 | **Every half inning** opens on "Kicker up!"; each new kicker walks in from the on-deck circle and is named with their spot in the order. | Auto (messages) · Lab |
| KB-20 | **Commercials**: a break of three ads before the match and at the seventh-inning stretch; one ad at each change of sides, with the teams swapping over before it; one ad during a relief change. No ad twice running, none again until the rest have been shown. | Auto |
| KB-21 | **The announcers' view** (KB-5), briefly, back from the break at every third change of sides (after the 3rd, the 6th and the 9th innings) and after a dinger; the other changes of sides come back straight to the kicker coming up. Never with the score box or LIVE over it (A-3): the desk's own line carries the score. | Auto (order) · Lab |
| KB-22 | **Replays**: a dinger, a double play, a play at the plate, an extra-base hit or a catch only a dive could reach is shown again (marked Replay) before the next kicker, **cut up**: the kick (the roll camera), the ball fielded (another camera), and the base it was run to if there was a call there (the slide, or not). The bar stays live. A replay of the field is never from high behind home: a **dinger** from low behind the plate, the ball going away over the fence; a **play at the plate** from down the third-base line; a **catch in the outfield** from the fence, looking in; anything else from **beside a dugout**. The camera stands still and turns to keep the ball; the field, the fence and the stands are drawn as it sees them, and everyone on the field is an athlete at a distance (TV-12), turned as the camera sees them. The studio show's highlights (KB-17) are seen the same way. | Auto (order; every camera draws) · Lab |
| KB-23 | **The end**: the last out or the winning run; the winners out and jumping on each other; then **the handshakes**, the two sides in line past each other, with **fireworks** over the stands if the home side has won (the crowd going home if it has not). The result card comes only after that: it does not cut the celebration or the handshakes short. | Auto (order) · Lab |

### On screen

| ID | Requirement | Check |
| --- | --- | --- |
| KB-24 | **The score box**, bottom left, three rows of one width stacked in a box: on top the two teams by three-letter code and their runs (the side kicking brighter); under it the inning (an arrow up for the top, down for the bottom) and the count (balls–strikes); under that the outs and a small diamond with the occupied bases lit; along the bottom edge the roller's arm as a thin bar. Live or Replay sits on top of the box; calls run along the top of the picture. It is over every picture but the cards. | Auto · Lab |
| KB-25 | Calls along the top: "Ball", "Strike", "Foul", "Ball four: *Name* walks", "Strike three: *Name* is out", "*Name* kicks to left", "*Name* lays one down", "Caught by *Name*", "*Name* dives and has it!", "Safe at first", "Out at second", "Double play", "Sac fly: *Name* scores", "Dinger! *Name*, 3 runs", "Now rolling: *Name*", "Kicking 4: *Name*", "Kicker up!". | Auto (messages) · Lab |
| KB-26 | A match runs some 40–46 minutes on screen with its breaks (longer since walks came back with the situational balls, and since the orders are walked through one kicker at a time and each kicker is introduced, KB-50, KB-51). Nobody has to watch it all: play a table and the ticket settles after it, as before. A match settled while you were away picks up, when you come back, at the last roll. The length is what the show comes to, **not a requirement** (docs/SPORTS-TV.md): it can run as long as a real broadcast of the sport. | Auto · Game |
| KB-27 | A highlight is a dinger, a double play, a play at the plate or a diving catch: from the roll through the call. | Auto |
| KB-28 | **A run across the plate** has its close-up when nothing is there to stop it. A run that adds to a lead: across, one fist pumped on the way by. A run that ties it or takes the lead: more of it, up off the ground and roaring, a team-mate there to meet them. A dinger is trotted home. A play at the plate is the base camera's (KB-3), with the slide or the charge. | Auto (which) · Lab |
| KB-29 | **The winning run** (the home side going ahead in the last of the ninth or later): the bench clears to the plate. If nothing can stop the run (a dinger, a sac fly, no throw to the plate) they are out at once and waiting, and the runner trots in, jumps and stomps on the plate. If there is a play on it they wait until it is called. The picture stays on the plate until the result; no replay. | Auto (when) · Lab |
| KB-30 | **Before the next roll** the ball is never just back in the roller's hand. From high home the play carries on: the runners who are out or home walk off to the dugout, the fielders go back to their places, the ball is thrown in (KR-37). Then a replay (KB-22), or a two-second close-up: the roller taking the throw, or the next kicker on their way up; then the roll camera. On the third out nothing goes back: the sides change over from where they stand. | Auto (order) · Lab |
| KB-31 | A play has two close cameras at most, each at least two seconds and two seconds apart (KB-6), chosen in this order: the fence for a dinger, a play at the plate, the run that wins it, takes the lead or ties it, a catch in the outfield, any other run across the plate, the last close call at a base. | Auto |
| KB-32 | **A steal or a wild roll** leaves the roll camera for high home: the runner going, the catcher's throw (or the ball at the backstop), the call; then the ball back (KB-30). | Auto · Lab |
| KB-33 | **Who is seen waiting** is who kicks next: at "Kicker up!", after a change of sides and through a relief change, the kicker at the plate is the one about to kick. | Auto |
| KB-34 | **A foul** leaves the roll camera's picture, so the director cuts to high home to show where it went: into foul ground, where a ball boy runs out from the wall for it (or a fielder gets under it and it is caught). Back on the roll camera, the umpire throws a new ball out to the roller from behind the catcher. | Auto (order) · Lab |
| KB-35 | **Struck out**: the kicker does not just vanish. Head down, a kick at the dirt, and the walk off; then high home for the walk back to the dugout while the ball goes back to the roller (the third out is the change of sides instead). | Auto (order) · Lab |
| KB-36 | **The catcher makes the play**: across to the line the roll is coming in on, down on it with both hands, up with it in hand (seen: the kicker is out of the box), a step and a throw back to the roller, who takes it. | Lab |
| KB-37 | **The kicker on deck** is seen in the cut-away cameras, by the circle, swinging a leg. | Lab |
| KB-38 | **The uniform** is a ball player's: trousers to the knee, socks up to them in the side's other tone, black cleats. | Lab |
| KB-39 | **Cheering is a ball game's**: both arms up, clapping, a fist pulled down by the hip, a hand up for a high five from the team-mate waiting at the plate. Not a footballer's star jump and roar. | Lab |
| KB-40 | **The change of sides**: everyone jogs at their own pace (the quick ones are in first), the side coming off to its own dugout from wherever the last play left them, the other out of theirs to their places. | Lab |
| KB-38 | **Every player is always their own animal**: a runner standing on base, the kicker on deck, the sides changing over and the winners celebrating are each drawn as who they are (their own kind and their place on the team), never as another of their side; the base coaches are the manager's kind. The same in the highlights. | Auto (`tests/highlights.mjs`) |
| KB-41 | **Held wide, cut in once** (9 December, from the reference below): after the kick the play is held on the wide camera at least 2.5 s (`WIDE_FIRST`) before a close camera cuts in, and a close camera is for the play's end (the catch, the plate, the last call at a bag). A **double play** stays wide through the turn, the close at the bag kept for its replay. After the last close, with no call to come and no run to cross, the director stays on it a moment (1.6 s) and goes to the reactions: never back out to a wide shot of a play that is over. A run across the plate is held across and a step or two on, not on the empty plate. | Auto |
| KB-42 | **The reaction before the replay**: a play shown again is first reacted to: the bench of the side it went for, up off it (2.2 s, `REACT_SECS`), after the runner and the baseman at the bag (KB-30); a dinger has had its own through the trot. | Auto |
| KB-43 | **Replays slowed, from other cameras**: every replay at half speed (`REPLAY_SPEED`; a dinger's flight at 0.65), two angles (the kick from the roll camera, the play from the field's replay camera), three where there was a call at a bag or the plate (the bag close up); the stinger over the cut in and out. A ball deep in the outfield is shown again from the outfield looking in, not from beside a dugout where everyone is a dot. A dinger's replay runs to the ball over the wall and comes down on the outfielder nearest it, not on empty grass. | Auto · Lab |
| KB-44 | **The ground in the picture** (CC-7): no camera on the field shows empty sky. Following a high ball a camera tilts up only until the ground under the ball (where the players are) is at the middle of the frame; past that the lens widens to keep the ball (up to 1.2 radians), and past that the ball goes out of the top before the players go out of the bottom (`reframe`). | Auto |
| KB-45 | **The highlights as packages** (the studio show's and the match reel, HL-10): each play as the reference packages cut it, the roll, the play wide, how it ended close, the runner at the bag and the bench (to the end of the reaction, at most 6 s past its moment: `REACT_MAX`), then slowed where it was decided (the turn, the catch, the slide, the ball at the wall; the kick only when the play was decided at the foot). Every play in the reel is shown again slowed, the reel's time allowing (`EVERY_SLOW`). | Auto |
| KB-46 | **A dinger's trot cut to the reactions**: after the wall and the runners wide, the roller, the fans, the kicking side's bench up off it and the other bench sat still, back to back in an order by the seed, then the kicker close up rounding a base, wide, and home; never a sliver of a wide shot under two seconds between two of them (the one before is held on). The intents table has every one of them (A-11). | Auto |
| KB-47 | **Between rolls, close on the live feed** (SPORTS-TV BC-31): after a call, about one roll in two, the director goes close on the kicker (out of the box and back in, into the stance, rocking) or the roller (the catcher's throw coming back into the hands, looking in) for the end of the call and the wait, then back to the roll camera 1.1 s before the approach. It is the same figure in the same move at the same moment, only the camera changed; the wait runs up to 1.6 s longer for it, the roller taking a moment more over it (still rocking, looking in). | Auto |
| KB-48 | **A foul cut to live**: off the roll camera as it leaves the foot (after the kick seen out, as a ball in play) to high home following where it went (a ball boy has it, or a fielder under it), then back to the roll camera for the umpire's call and the new ball; the kicker's own time going on through it. | Auto |
| KB-49 | **After a play, the game goes on under every shot** (BC-31): the field, the bench, a replay, the roller taking the throw back and the desk are each on the play's own clock (`w0`), picking up exactly where the shot before left it. The roller is shown taking the ball only while the throw is still coming (straight from the play if need be). A **bench** is a camera on that bench then (`benchNow`): the kicking side's nine less whoever is on a base or at the plate, a runner home in it about 4.5 s after crossing with the hands out for them, the outs back in it; the fielding side's rollers not rolling and the manager; up off it after something for them in the last ten seconds, sat otherwise. | Auto |
| FR-4 | **The bags are covered, and nobody throws to an empty one.** On a ball down the covers break for their bags as it is kicked: first by the first baseman, or by the roller when the first baseman has gone for it; second by the middle infielder not fielding it; third by the third baseman (the shortstop when he fields it). The first baseman keeps to his bag: a ball the roller or the second baseman can field nearly as soon (tuner: *First baseman stays home*) is theirs. A throw waits until its cover will be on the bag as it gets there (*Cover on the bag first*); with no out to be had that way, the ball is held. A man covering a bag is never sent to back up another. A runner doubled off a base on a catch is thrown out only by a throw to a bag its cover has got to. | Auto (every throw to first arrives with its cover on the bag) |
| KB-50 | **The kicker coming up is introduced, as a ball game's broadcast does it** (9 December). Not hurried: 4.4 s the first time a kicker is up (`UP_FIRST`), 3.2 s after (`UP_SECS`), 2.6 s when the close camera has already had them waiting (`UP_QUICK`). A lower third in from the left (past its place and back), their portrait, number, name (typed on) and place in the field; the first time up their season (`.AVG`, hits, home runs if any, RBI; last season's line, labelled so, before they have played this one), later in the game how today has gone (`1-FOR-2`, HR, RBI, BB, K) and the season's average. While they are up, their name and today's line (or the average) along the bottom. Between the halves, **Due up**: the side coming in to kick, the next three in the order, each with the season's AVG, H and HR (HR left blank when none). Season lines come from the stored season (`playerSeason`, `ui/channels/index.js` passes them as `who.season`); today's from the game's own rolls, counted as the box score counts them. | Lab |
| KB-51 | **The lineup cards, walked through over the live picture of practice** (9 December; the card and the walk-through one since 10 December). Each side's card down the left of the picture (its mark, its code, the nine in order with their places), the field moved over beside it; one kicker at a time (3.6 s each, `ORDER_SECS`, 18 beats, the visitors first) the light slides down the card to them (past and back) and their row opens to their season line (or last season's); a marker bobs over them on the field. On the field the side named is at its places taking practice: a coach rolls from the strip, a kicker of the other side kicks it, and it goes to the one named, who fields it and throws across; the rest of the kicking side by its dugout. Then the home side out to its places (`take`). | Lab |
| KB-52 | **Nobody goes anywhere like a robot on a line** (9 December). Off and on the field (the change of sides, the home side taking the field) and the ball boy: each starts when they notice (their own delay), gets up to speed at their own push, never past their top (a jog by their speed, 9–15.5 ft/s; one in five, and the catcher in their gear, walks it), eases to a stop, on a bow off the straight line, to their own place (spread along the dugout, not one point). Their stride drawn from the ground covered, not the clock. The ball boy runs out at a ball boy's pace (12 ft/s), down for it, a moment, and back at a jog. On the high camera no small figure is one still drawing: stood about, each has its own fidget (weight on a leg, head round, hands on hips, arms folded, on the knees, on the toes), a drawing held 0.4–0.85 s then another; hops, a windmilling arm and practice kicks go through four or more drawings, not two. | Lab |
| KB-53 | **The kicker never pops; every change of place is walked** (10 December). The kicker is drawn from one place on the picture for the whole at-bat (the first kick's); where each other ball comes in is met by moving the body there on the ground (`off` per kick, `shifted()`): the routine between rolls steps the feet across to the new spot (a shuffle, or the steps back into the box), never a slide of the picture. The walk in from the on-deck side is the at-bat's own on the rig (stepped from off the picture, or from nearer when the first roll is soon, at 1.3 m/s), straight into the routine; the at-bat's end (struck out: head down, hands to it, a kick at the dirt; walked: turned for first) is the plan's own, so the call's picture carries on from the roll's, and the walk off sets out from where they stand. Each hand-over (routine into the kick's stance, the kick's end into the routine) is mixed over eight frames. A foul followed out no longer runs the plate's clock ahead (the call after it is on the at-bat's time). Fixed on the way: every move on the at-bat's clock held its planted feet only for its first 99 seconds of the broadcast (a print's "for ever" was the number 99), so from then on the kicker and the roller floated and dropped. | Auto (tests/kickball.mjs) · Lab |
| KB-54 | **The high camera's players are animated bodies, not flip books** (10 December). Every figure on the live overhead is a stick figure about ten pixels tall (the old eleven-point body), posed afresh every frame of 24 (`js/ui/kbmini.js`), driven by the beat's own motion read a 24th of a second at a time behind and ahead of the moment (`kbStrides`, `motionOf`): the run by the ground covered with the arms swung wider than life; leant into a start and sat back braking, carried on past and settling after (a damped spring on the acceleration); down into the knees just before they set off, leap, dive or throw (anticipation, from the motion ahead), stretched off the push, squashed on a stop or a landing; one doing eased into the next over eight frames and more; a turn through the front, never a flip; stood about never still (breathing, the weight foot to foot, hands to hips, arms folded, bent on the knees, each their own pace); a throw as gather, arm back, release, through; a coach's arm round and round, a celebration's jumps, the on-deck kicker's practice kicks, all continuous. Outlined dark with a shadow, as the old drawings were. | Lab |
| KB-55 | **The fielders play the ball, all of them** (10 December). A fielder the play sends nowhere still goes where a fielder goes for that ball, at the pace it asks for (a jog for a routine fly, a run for a ball through): an outfielder backs up the one going for it, or comes in behind a ground ball; an infielder shades to the ball's side, or out as a relay on a ball to the outfield; the catcher down the first-base line behind a throw there; the roller off the strip to back up; each from their own moment of reading it (`duty`). And a ball going by close to one who is not playing it gets a reaction: a stab down at one skipping past, a grab up at one over them, their eyes on it after. | Lab |
| KB-56 | **The catcher catches it** (10 December). On a roll not kicked the catcher reads it (the weight over to its side), takes the hands down to its path early, meets it out ahead on the dirt, gives with it (hips down, hands drawn back under: the squash), cradles it to the chest and comes up: five poses on the ball's time (`receive`, `meet`, `give`, `cradle`, kbmoves.js). The ball runs on past the plate into the hands at its size going from the kicker's scale to the catcher's, the call's picture carrying it on if it begins first (`CATCH_IN`). | Lab |
| KB-57 | **First base stretches out to the throw** (10 December): from the target at the bag, out along the throw from half a second before it gets there, the front foot reaching, the hips down, the glove out at it to take it early; never a reach up from standing. | Lab |
| KB-58 | **Runners run like runners** (10 December). Pulled up by a catch they slow over a few strides, not stop dead (out, the head goes down); out or home they go off to the dugout at a walk (a jog for one who scored) easing into it and out of it on their own line, not at one speed on a rail. With two out and a full count the runners go with the roll; on a foul they plant hard, sit back on it, turn and jog back to their bag (`runOnFoul`). Below two out they hold for a fly and tag (KR-22, the sim's). | Lab |
| KB-59 | **The catcher and the kicker give each other room** (10 December). The catcher sets up no nearer the kicker than a body's width on the picture (`ROOM_PX`, 17 px between hips), measured from where the kicker's hips come nearest through that ball's own swing (the step in included, from the at-bat plan's pose), so the kicker never stands over the catch. As the kicker loads, the catcher sinks and leans away from their side with the hands drawn in out of the leg's way (anticipation, `roomL`/`roomR`), held through the swing; on a miss straight out of the lean down to meet the ball under the leg. On a take the kicker leans away and shifts their hips off the plate a touch as the catcher takes it, and comes back. | Lab |
| KB-60 | **Stats as totals, baseball's formats; standing, walking and the ball as a body would** (10 December). *Numbers:* Kickball's pregame, matchups, SportNet leaders and team stats and the Book's hovers give the season as totals (hits, runs, strikeouts, innings) and the rates that are versions of those totals (batting average, on-base, ERA), never a count a game: the per-game columns (K/G, R/G, RA/G) are gone. Printed as baseball prints them: averages `.312` (no leading zero, `1.000` at the top), ERA `3.18`, innings in thirds `45.2`, home and road records `.583`. Ranks go by the numbers shown. *Standing:* the high camera's players stand on one leg at a time, feet apart and planted, hips over the standing foot, the other knee unlocked and its heel light, the shoulders back over the hips (counterpoise), the weight going across every few seconds with a little overshoot and the arms following an eighth of a second late; legs solved to the feet so nothing slides. *Walking:* the kicker walks up to the plate (and between kicks) through the walk's own cycle (heel strike, loading, mid-stance, terminal stance, gaits.js), timed to the prints, feet either side of the line walked (they had been set across the box's line, so every other step was long: a limp). *No slide at the plate:* the at-bat's end (struck out: hands to the head, hung, a scuff at the dirt, stepped round and walked off; walked: off to first) is a move on the ground from the kick's own end (`kickerTail`), not a still pose turned on its feet. *The ball:* in the fielder's hands from the take to the throw on the high camera (between both hands, the throwing hand once the throw is under way), eased out of the hand and into the next one; loose, it stretches along its way with speed, squashes flat the frame it bounces, turns as it goes, and leaves a faint trail when quick (Williams' bouncing ball), on the high camera, the close cameras and the roll camera. | Lab |

### The reference (9 December)

Watched in the owner's browser, a camera cut found wherever the picture changed (a detector run in the page over the
video, every cut's time and a picture of it): Game 1 of the 2024 World Series as broadcast (FOX; an ordinary stretch
of innings and the last inning, the walk-off grand slam), and MLB's own highlights of the game. What the director does:

- **The pitch** from centre field, held 4–10 s; between pitches the pitcher, the batter and a dugout close up,
  1.5–9 s each, never a wide shot held on nothing.
- **A ball in play**: the wide camera at the crack of the bat, held 3–10 s following the ball and the runners; one
  tighter shot for how it ends (the catch, the slide at the bag), about 2 s.
- **The reactions**: two or three shots of 1.5–3 s (the batter on the bag, the pitcher, a dugout, the crowd).
- **The replay**: the network's stinger, one to four angles none of them the live one (low down the line, high
  behind the plate, tight on the runner), in slow motion, 3–16 s each, the stinger out.
- **The walk-off grand slam**: the pitch, the flight (3.6 s), the batter rounding first wide (4 s), the crowd (2 s),
  the stadium from above (2.7 s), the batter close (1 s), the pitcher's head down (2 s), the trot (5 s), the other
  dugout (2 s), the run home into the team at the plate held 12.7 s, the celebration cut wide and close; the replays
  only after it, four angles, slowed.
- **The highlights**: per play the pitch, the play wide, the result close, a reaction, one slow replay: 15–25 s.

What Kickball did differently, and is changed (KB-41 … KB-44): the wide shot cut to a close one after 2 s, mid-play on
a double play (the throw on to first never seen); after a close camera it went back out to a wide shot of nothing;
no reaction before a replay; replays of 1.5 s and 2.2 s at full speed; replay cameras tilted up after a high ball
until the picture was night sky with the players a row of dots at the foot of it, or (the dinger's) eased onto a
stretch of wall nobody was at.

## Decided

- The sport is **Kickball**; "Kicker up!" is the umpire's call.
- **Fouls are not third strikes.**
- **Roll, spin, bounce**: the kicker guesses the delivery. Right, they do what they want by their place in the order:
  a deep fly, a hard liner, a grounder or a bunt. Wrong, the roll decides the outcome. Either way the speed and the
  direction still modify it (square, pulled, pushed, hooked, weak, missed).
- Force outs at the base; everyone else has to be tagged.
- Lead-offs, steals and throw-outs are in; wild rolls too.
- One relief roller at a time, two a team; a tiring arm improves the kicker's chance of a good kick.

## Interpretations to confirm

1. **What the roll decides when the delivery is misread**: a roll, a grounder; a bounce, a pop-up; a spin, a slice (a
   soft liner curling foul-ward). A misread bounce hit square is a blooper over the infield, which often drops. Say if
   the three should give something else.
2. **What each kicker wants**, by spot: 1–2 liners and grounders (a bunt one time in ten); 3–5 deep flies, then
   liners, never a bunt; 6–9 grounders and liners (a bunt one time in ten). With a runner on third and fewer than two
   out, everyone lifts it more. Say if a kicker should pick by the situation more than by the spot.
3. **The cells you did not give** follow the ones you did: one step early pulls, one step late pushes, two steps
   misses; aimed one step outside the ball pulls, one step inside pushes. Both a step off the same way is hooked foul;
   opposite ways cancel into weak contact.
4. **Balls** as two extra lines off the plate, so the same step rule covers chasing one: never square, usually a miss.
5. **A foul caught** in the air is an out (KR-11), rare (8 in 100 flies and pops kicked foul).
6. **Base coaches as a judgement, not a guess**: send or hold by the ball's distance against the runner's speed, with
   an error on it; the fielder throws for the runner there is a chance of. Runners are thrown out stretching about
   three times a match.
7. **Errors** are in (bobbles, wild throws), about two a match. Say if fielding should be clean.
8. **Relief**: two relief rollers a team, the manager's call between kickers, no coming back. About two changes a
   match (one a side).
9. **Extra innings** with a runner on second from the tenth, so a tie ends quickly. No draws, so every ticket settles.
10. **Bets**: win, win by 2 or more, win by 5 or more. Say if you would rather have something of the game's own (a
    team to kick a dinger, a shutout).
11. **Commercials**: one ad at each change of sides rather than three (seventeen changes a match), full breaks before
    the match and at the stretch. Ads come round again within a match, unlike Packing's, because there are more slots
    than ads.
12. **Length**: about 36 minutes on screen (some 200 rolls and 65 balls in play). Say if it should be nearer
    Globall's 15: the levers are the wait before a roll and the broadcast speed (tuner).
13. **Two close cameras a play at most** (KB-31), each two seconds at least. A long play with more close moments than
    that keeps the two that matter most and stays high for the rest.
14. **Walks are rare** (under one a match): a kicker puts the ball in play within two or three rolls, as in kickball.
15. **The kicker's stance** on the roll camera: a right-footer stands to our right of the plate and steps in to it; a
    left-footer to our left.
16. **Built**: the umpire's twirled finger for a dinger (the field view, once the ball is over the fence); the catcher seen throwing down to a base on a steal from the roll camera
    (up out of the crouch and throwing, over the roller to second or across to third, before the high camera; STEAL_TAIL). **Not built yet**: a pick-off throw to a runner leading off (a runner is only
    thrown out stealing or going back after a catch); a close-up of its own for a diving or leaping catch in the
    infield (the outfield has one).

17. **The replays' cameras** are chosen by the play (a dinger, a play at the plate, a catch, anything else), one a
    replay. Say if a long play should cut between them, or if the live play should use them too.
18. **The uniform** is still Globall's cut (shirt, shorts, socks). Say if Kickball should have its own (long trousers, a
    cap): the athlete takes a look per part.
19. **Into the catcher** only happens when the catcher already has the ball as the runner arrives and there is no force.
    A throw that gets there with the runner is a slide and a tag as before. The ball comes loose 15% of the time
    (tuner: "Ball jarred loose at the plate"). Say if that should depend on the runner (the boopers hit harder).
20. **How hyped a run is**: four levels, by what it does to the score: adds on, ties it, takes the lead, wins it. A run
    that only cuts a deficit counts as adding on.
21. **The bench clears only for the winning run**, and only the home side can have one (the visitors' lead in the ninth
    still has a half inning to stand up).
22. **After a foul** the ball still comes back off screen (the roll camera does not leave). Say if the catcher should be
    seen throwing a new one out.
23. **Which close-up fills the wait** for the ball: the roller taking the throw whenever it is still in the air when the
    high camera has finished, otherwise either that or the next kicker, evenly.
24. **"Parody that makes sense"** in the lineups I read as variety that makes sense: each side fields its order its
    own way, within what suits the kicker (KP-6). Say if you meant something else.
25. **Left-footers "moonwalking"** I read as a fault (they walked in backwards), and fixed it.
26. **Sac flies are rarer** (0.1 a match, from 0.4): the arms are faster, so fewer runners are sent home on a fly. Say
    if they should come back (the coaches' nerve is in the tuner).
27. **First to third on a single** still happens on a ball fielded deep (tuner: "First to third: how deep"), as well as
    on an error.
28. **Steals**: second and third only, one runner at a time, no steals of home and no pick-offs. About two tries a
    match.
29. **The wave** runs for five seconds in every fourteen through the seventh inning, both halves.
30. **Replays are longer and more of them** (extra-base hits and great catches too). That is most of the extra length;
    say if only the biggest plays should get the full cut-up.


## As built: the numbers the report shows

With the tuner's defaults, 400 matches (`npm run report:kickball 400`): 9.1 runs a match; about 29 hits (23 singles,
4 doubles, 0.2 triples) and 1.8 dingers. About 200 rolls and 78 kickers a match: 53 balls, 20 called strikes, 45
misses, 16 fouls, 65 put in play. Of the kicks, 33 are square, 34 a step off, 7 hooked and 8 weak; the delivery is read
on 55% of kicks. Balls in play are hits 56% of the time kicked square, 35% a step off, 23% on weak contact. 0.7 walks
and 11 strikeouts; 18 caught in the air (5.5 with a dive, 4 that only a dive or a leap reached); 1.8 double plays, 0.1
sac flies, 2 errors; runners out on the bases, 1.5 forced, 2.6 tagged, 0.7 doubled off. 1.3 bases stolen and 0.8
caught stealing; 0.8 wild rolls. 2 relief changes a match; 11.5% go to extra innings; 67% are won by two or more and
21% by five or more (either side). By spot in the order the volume kickers still get on most and the boopers hit the
dingers. Of the runs, 4.5 a match come home at a run, 3.1 at a trot, 0.9 sliding; a runner goes into the catcher 2.4
times a match and jars the ball loose 0.3 times. After a ball in play the ball goes back to the roller in one throw 61
times a match, by the cut-off 0.3 times, and is carried 4 times. A match runs about 36 minutes on screen with its
breaks (31–42, the long ones in extra innings): three minutes more than before, for the kick seen out, the foul balls
and strikeouts followed, and the longer replays.
