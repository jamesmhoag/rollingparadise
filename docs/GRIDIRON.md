# Grid Iron

The Sports Book's American football: **Grid Iron** (the wall's *Gridiron* set, its test card replaced by the game).
Eleven a side, four quarters of 15:00, on the same TV as Prize Packing, FastCar, Globall, Kickball, DribbleHoops and
Beast Racing (docs/SPORTS-TV.md; Stage 1 holds for it). Same 160×120 picture, same six tones, same CRT, same low-res
pixel style.

The heart of it is the faceoff every Sports Book game has (docs/GLOBALL.md): two sides pick at once and a read decides
it. Here it happens twice a snap. **The call**: the offence's play (a run or a pass, and which) against the defence's
(stack the box, sit in a zone, play man, blitz, drop deep), so a good call gets a head start and a bad one starts behind.
**The conflicts**: then the play is run as a chain of one-on-ones, each a roll of one player's numbers against
another's: the line's blocks against the rush, the runner against each man who gets to him (juke, spin, stiff arm, run
him over, or go down), the receiver against his cover, the pass against the hands that reach for it, the ball against
whoever is trying to rip it out. Every yard on the field is the sum of those. A tired or frustrated player loses more
of them and draws more flags.

It is shown as football is: one camera high on the home sideline following the ball, a close camera in the huddle and
on the play callers in their headsets, replays from the end zone, a home crowd that comes up for its side's touchdowns,
stops and takeaways, two benches on opposite sidelines, and a half-time show with a fan kicking for a prize and a race
against the mascot and the live beast it is dressed as.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it (`tests/gridiron.mjs`);
**Report** means the balance report prints it (`npm run report:gridiron`), to tune against rather than pass or fail;
**Lab** means open `tv.html` (Grid Iron: match / Grid Iron: studio) and look; **Game** means play it in the Sports Book.

Where it lives: the rules and the broadcast's beats in `js/sport/gridiron.js`, the pictures in
`js/ui/channels/gridiron.js`, the teams and players in `js/content/gridteams.js`, the numbers in `js/content/tuning.js`
(`gridiron`), the Book's side in `js/run.js`.

**Built** is the first pass of everything below (3 December 2026). What is in the requirements but not on screen yet is
listed under *Not built yet* at the end; a requirement it touches says *(not built yet)*.

| ID | Requirement | Check |
| --- | --- | --- |
| GI-0 | Grid Iron has its own set on the Book's wall, labelled with the sport and its line, on the floors the tuner puts it on (SB-1); its test card is replaced by the game. | Auto · Game |

## Stage 20 — The field, the stadium and the teams

### The field

Distances are in **yards**, as the real field's are. Along the field x runs from one back line to the other; across
it, y runs from the far sideline (the visitors') to the near one (the home side's and the main camera's).

| ID | Requirement | Check |
| --- | --- | --- |
| GF-1 | The field: **100 yards** goal line to goal line and **53⅓** wide, with an **end zone 10 yards deep** beyond each goal line (120 in all). A white border; a line every 5 yards and a number every 10 (10 … 50 … 10); short ticks every yard along both sidelines and both rows of hash marks; the goal lines; the try line two yards out. The numbers read from their own sideline (the yard line between the two digits, their tops toward the sideline): on television the far side's upright, the near side's upside down; the home team's name in each end zone reads from the field. **The paint fades with distance**: chalk white close to the camera, a light hint further off, and far away only a step lighter than the grass under it (dithered across each change), so a wide shot down the field is not a sheet of bright lines. | Auto · Lab |
| GF-2 | **The home field**: the home team's logo (its mascot's emblem and its code) at centre field and **the home team's name painted in both end zones**. Each team plays at its own stadium (its name on the pre-game card). | Auto · Lab |
| GF-3 | **Goal posts** on the end line at the back of each end zone, centred: a post up to a **crossbar 10 feet high and 18 feet 6 inches wide**, with **uprights 35 feet above the crossbar** (45 feet in all), padded at the foot. A kick is good when it passes between the uprights and over the bar. For a kick at the posts **the net is raised behind them**: a mesh on two poles a couple of yards back, wider than the uprights, from over the crossbar to near their tops. The ball carries on past the end line (drawn behind the posts once it is beyond them, never across their front) into the net, which bellies back where it went in, pinches round the ball, swings and settles while the ball drops down the mesh to its foot; a kick wide of the uprights goes into it too, a short one falls short of it. | Auto · Lab |
| GF-4 | **The sidelines**: the home team's bench, players and staff on the near side, the visitors' across the field on the far side, each between the 30-yard lines: the head coach and the play callers on their feet in headsets, the players not on the field standing or sat on the bench, an equipment manager with the water and the balls. | Lab |
| GF-5 | **The stadium**: stands round all four sides, full. The home crowd fills it but for the visitors' block behind their bench; the cheerleaders in front of the home stands; the mascot on the home sideline. **The crowd belongs to its stand**: far off, where a seat is smaller than a pixel, the crowd is a speckle of its people's tones fixed to the stand (cells about a pixel across, by how much stand a pixel covers), so it moves with the stand as the camera does and never crawls across the screen. The main camera sits up in the home stand behind its wall: only a stand the camera looks out at is drawn (never its own wall's plane in front of it, which would be a row of giant heads). | Lab |

### The teams

Twelve teams of their own (`js/content/gridteams.js`), each with a name, a three-letter code, a stadium, a uniform in
the six tones (light or dark jersey, a pattern), **a mascot that is one of Beast Racing's beasts** (docs/BEASTRACE.md:
the Bears' a bear, the Elks' an elk …), a head coach, an offensive and a defensive coordinator (any of the twelve
animals), a way of playing, a squad, and a record from before the House started keeping count.

| Unit | Positions | Built for |
| --- | --- | --- |
| Offence | **QB**; **RB** (tailback); **WR** ×3 (wideouts); **TE**; **LT, LG, C, RG, RT** (the line) | QB: arm, accuracy, reading the defence, keeping his feet in the pocket. RB: speed, a juke, power, hands. WR: speed, routes, hands. TE: size, hands, blocking. Line: strength and blocking; the tackles quickest, the centre the brain |
| Defence | **DE** ×2 (edge rushers), **DT** ×2 (the nose and the three-technique), **OLB** ×2, **MLB**, **CB** ×2, **FS**, **SS** | DE: the rush and setting the edge. DT: strength in the run lanes, pushing the pocket. MLB: the run and the short middle. OLB: the edges, the flat, the blitz. CB: speed and coverage, the hands for a pick. FS: deep help. SS: the run support |
| Special teams | **K**, **P**; a returner (a WR or CB); gunners (CBs) | K: leg and aim. P: leg and hang time |

| ID | Requirement | Check |
| --- | --- | --- |
| GT-1 | Every player is one of the twelve animals (owl, hog, fox, ant, yak, emu, olm, eel, cod, bat, asp, fly); a squad mixes them. Each has a **name**, a **number** worn front and back, a position, and the numbers his position is judged by: **spd** (speed), **str** (strength), **agi** (the juke and the spin), **hands**, **blk** (blocking), **rush** (getting past a block), **cov** (coverage), **tkl** (tackling), **arm** and **acc** (a quarterback's), **leg** and **aim** (a kicker's and a punter's), **disc** (discipline: the flags he does not draw) and **stam**. No two are alike. | Auto |
| GT-2 | A team's way of playing: how much it **runs** (against passing), how **aggressive** it is on fourth down and with two-point tries, and how often its defence **blitzes**. Those lean every call (GR-3, GR-4). | Auto · Report |
| GT-3 | A team's record (played, won, lost, points for and against, home and road) and form; a settled game adds to both teams', kept in this browser across runs, and the rest of the league plays too (a game played out from a seed for each pair, never a result drawn), as the other team sports' leagues do. | Auto |
| GT-4 | **The people**: players are animals in padded bodies (broad shoulder pads under the jersey, the numbers front and back) wearing **helmets in the classic leather look**: dark leather (the light side's in shade, the dark side's darkest), a cap of stitched panels longer front to back than across and flat over the crown, a brow rim low over the eyes, ear flaps hanging over the jaw with their holes, a raised strip down the middle from brow to nape in the side's light or hint tone, a chin strap, no face mask (the animal's snout, beak or jaw out in front) while they play modern football. Coaches vary in age, size and shape, wear team gear and a cap or a hat; **the play callers wear headsets**. The referee (the **white cap**) and the officials wear stripes. |  Lab |
| GT-5 | **The bench**: six backups a team (a quarterback, a back, a receiver, a lineman each side of the ball, a defensive back), each a step down from the starters. A man hurt (GR-20) is replaced by his group's backup; every count from then is the backup's own. | Auto |

## Stage 21 — The rules

### The coin toss and the kickoff

| ID | Requirement | Check |
| --- | --- | --- |
| GR-1 | **The coin toss**: the visiting captain calls it; the winner (usually) **defers**, so the other side receives the opening kickoff and the winner receives the second half's. | Auto |
| GR-2 | **The kickoff** (the 2026 rules). The kicking team kicks from **its own 35**; its other ten line up at the **receiving team's 40** and cannot move until the ball hits the ground or is touched in the landing zone. The receiving team has **at least five on its 35** (the setup zone, up to four more there), and its returners in the **landing zone (its goal line to its 20)**. A kick must **land in the landing zone**, and nobody may fair catch it there: it is returned. Into the end zone: a **touchback to the 35** (to the 20 for a kick from the 50 after a penalty). **Short of the landing zone, or out of bounds: the ball at the receiving team's 40.** | Auto · Report |
| GR-2a | **The onside kick**: a side behind in the fourth quarter may say so and kick onside instead (the other side told; both lines as for an onside); recovered by the kicking side about one time in five. | Auto · Report |
| GR-2b | **After a safety** the side scored on free-kicks (a punt) from its own 20. | Auto |

### Downs and distance

| ID | Requirement | Check |
| --- | --- | --- |
| GR-3 | **The offence's call**: before each snap, with the **40-second play clock** running, the play caller (the head coach or the offensive coordinator, in the quarterback's helmet through the headset) picks a play; the quarterback calls it in the huddle, they break, line up **under centre or in the shotgun**, he reads the defence and may change it (GK-7), calls **hike**. The plays: **inside run**, **outside run**, **quick pass**, **deep pass**, **screen**, **play action**. ~~The call leans to **down and distance** (third and long passes; third and short runs), the score and the clock (behind late: passes and the sideline), and the team's own lean (GT-2), never always the same.~~ (the lean withdrawn 10 December with GK-2: the call is what works against what is expected, GK-40 … GK-44) | Auto · Report |
| GR-4 | **The defence's call**, at the same time: **stack the box** (eight up, against the run), **zone**, **man**, **blitz** (an extra rusher, a man short behind) or **prevent** (deep, give up the short ones). It leans to the situation as the offence's does (third and long: zone, prevent late; short yardage: the box), and to the team's lean to blitz. | Auto · Report |
| GR-5 | **The calls read**: each offensive play has defences it goes well against and badly against: a run against a stacked box goes badly, against prevent well; a deep pass against a blitz is a race (a sack or a big play), against prevent badly; a screen or a quick pass beats the blitz; play action freezes a stacked box. A good read leans every conflict in the play (GR-6) the offence's way, a bad one the defence's. | Auto · Report |
| GR-6 | **The conflicts**. A play is run as one-on-ones, each a roll of the two players' numbers (and the read, and the sides' strengths, and their legs): **the line** (each block against a rush or a run fit: holds, or is beaten), **the runner** against each man who reaches him (he **jukes**, **spins**, **stiff arms**, **runs him over** or **out runs** him, or is **tackled**), **the protection** (the rush gets home before the throw: a sack, or the quarterback escapes and scrambles, or throws it away), **the route** against the cover (open, or blanketed), **the throw** (on the money, or off), **the catch** (caught, broken up, **tipped at the line**, or picked), and **after the catch** the runner again. The play stops when the runner is down (a knee or his seat on the ground), out of bounds, in the end zone, or the pass is incomplete. | Auto · Report |
| GR-7 | **Ten yards in four downs**: a gain past the line to gain makes a **new first down and ten** (first and goal inside the ten). Short of it after fourth down, the ball goes to the other side where it stopped (a turnover on downs). | Auto |
| GR-8 | **Fourth down**: the caller **punts**, tries a **field goal** (in range for its kicker) or **goes for it**, by the distance, where the ball is, the score, the clock and how aggressive the team is (GT-2). | Auto · Report |
| GR-9 | **Turnovers**: a pass picked off (**interception**) and returned; a ball carrier who **fumbles** (stripped, or knocked loose on a hit) before a knee or his seat is down: a **loose ball** that either side may recover; a pass that hits the ground is dead. A takeaway is the other side's ball where it ends. | Auto · Report |
| GR-10 | **Penalties**, each with its flag, its yards and its call: **false start** (−5, the down again), **offside** (+5), **holding** (−10), **defensive holding** (+5 and a first down), **pass interference** (the spot of the foul, a first down), **roughing the passer** (+15, a first down), **face mask** (+15), **delay of game** (−5). A **tired** or **frustrated** player (his side behind, beaten on the last play, the drive going against him) or an **undisciplined** one draws more of them, and gets caught. A penalty can **stall** a drive or **keep one alive**. Half the distance to the goal when the yards would take it past. | Auto · Report |

### Scoring

| ID | Requirement | Check |
| --- | --- | --- |
| GR-11 | **Touchdown**: the ball carried or caught in the other side's end zone: **6**. Then **the try**: a kick from the 15 for **1**, or one play from the 2 for **2** (by the score and the clock: behind by two late, go for two). | Auto · Report |
| GR-12 | **Field goal**: a place kick through the uprights: **3**. Its chance falls with the distance (the ball's spot plus the 17 yards back to the hold and the end zone) and rises with the kicker's leg and aim; missed, the other side's ball at the spot of the kick. | Auto · Report |
| GR-13 | **Safety**: a ball carrier tackled (or a quarterback sacked) in his own end zone: **2** to the other side, and the side scored on kicks to them from its 20 (GR-2b). | Auto |
| GR-14 | **The punt**: the punter about 15 yards behind the line; the gunners down the field; the returner **fair catches** it or **returns** it (or lets it go: a **touchback** to the 20); now and then a punt is **blocked** or **muffed**. **The fair catch is the returner's read**: the gunners split wide go at the snap straight for him, the jammers holding them up, and get as close as their speed takes them in the ball's hang time; with them on him as it comes down he waves an arm over his head and fair catches it, with room he catches it and runs (the return starting with the gunners as close as they got). The punter takes the snap fifteen yards back; the rest of the cover release after the kick and come down in lanes, the return's line dropping back to make its wall. | Auto · Report |

### The clock

| ID | Requirement | Check |
| --- | --- | --- |
| GR-15 | **Four quarters of 15:00**; the sides change ends after the first and the third. Half time after the second. | Auto |
| GR-16 | **The clock runs** through a play and on between plays, **except**: an **incomplete pass**, a runner **out of bounds**, a **timeout**, the **two-minute warning** (at 2:00 of each half), a **score**, a **change of possession**, a penalty's flag being sorted out. Stopped, it starts again at the snap. | Auto |
| GR-17 | **The tempo is the offence's**: from the play clock's 40, a huddle uses most of it; **behind late (or to catch the defence)**, they go **no huddle** and snap it fast; **ahead late** they bleed it and **kneel** when the clock can run out. | Auto · Report |
| GR-18 | **Timeouts**: three a side a half. Taken by the head coach to **stop the clock** late (behind, on defence, or to save time on offence), to **ice the kicker**, or ~~to get out of a play~~ (withdrawn, GR-18a). | Auto · Report |
| GR-19 | **Overtime**, level after four quarters: one 10:00 period; both sides get the ball once (a touchdown on the first possession can be answered), then the next score wins. | Auto |
| GR-19a | **A tie** (10 December): still level after the one overtime period, the game ends a tie, nobody's win. The league counts it (W-L-T: *8-5-1*; a tie half a win in the winning share, the streak broken; home and road ties too), the House's tables and the draft's order take it as half a win, a bet on either side to win is a push (the stake back; a parlay plays on without that leg), the margins lose, the spread is settled on the score. The broadcast's end: both sides on the field, nobody celebrating, *A tie* on the final card; the Sport Network's standings show a T column for Grid Iron (and the records, home and road with their ties), its recap tells it as a tie, the highlights say *X and Y tie*. | Auto · Game |
| GR-20 | **Injuries**: a hit can hurt either man (the tackled or the tackler; more for the tired, less for those with stamina; tuner *A hit hurts a man*), about one or two a game. He goes down where the play ended and **the game stops for him** (the clock too). He is off **a few snaps** (2 to 7, and then back in), **the rest of the game**, or **weeks** (carted off; the weeks kept with the event, not yet carried to the next game). His group's backup comes on (GT-5); if that backup is already on, he plays through it. | Auto · Report |

### Fairness, the seed and the bet

| ID | Requirement | Check |
| --- | --- | --- |
| GS-1 | The same seed always plays the same game (watching and not watching agree). | Auto |
| GS-2 | The bets: **to win** (overtime and all), **to win by 7 or more**, **to win by 14 or more**, and **the spread** (BK-10). Prices from the price alone (sport/lines.js, BK-11). | Auto · Game |
| GS-3 | The game is played, not drawn: the tickets go on, the game its seed plays is the game. | Auto |
| GS-4 | The odds lean to form and the records; how much the odds say who wins is the tuner's (*How much the odds say who wins*), calibrated (content/calibration.js) so a side priced at p wins about p of the time. | Auto · Report |
| GS-5 | Every number in Stage 21 is in the Gameplay tuner (Build → Tuner → Grid Iron), with a label and a hover. | Auto |
| GS-6 | Games score like football: the report prints points a game, plays and yards a side, first downs, passing and rushing, sacks, turnovers, penalties, punts and field goals, kickoff results, fourth-down tries, how often a game goes to overtime, and the rules are tuned from it. | Report |

## Stage 23 — The play, played: matchups

Every snap is played out on the field, not drawn: twenty-two players, each with a job, each moving fluidly as his own
numbers let him, and every meeting of them settled by a **matchup**. There is one kind of matchup, not one for the
line, one for the backfield and one for the secondary: whoever meets, and however many of them, it is resolved the same
way, and what makes it different is the context: which of his ten skills each man brings to it (his PAST in that skill: docs/MATCHUPS.md), how many are on
each side, where on the field it is and what getting past means there. The yards, the sacks, the picks and the tackles
are what the matchups make, and the picture shows the players where the play put them (`js/sport/gridsim.js`).

### The four, moving and meeting

| ID | Requirement | Check |
| --- | --- | --- |
| GM-1 | **Power, speed, agility and technique**, every player's own. **Speed** is how fast he goes in a line and how quickly he gets up to it: run one way long enough and it is all speed. **Agility** is how quickly he changes direction: cutting, shuffling across, turning with a man; a quick man turns at once, a slow one swings round wide, and a quick man makes one who cannot turn with him miss before they ever meet. **Power** is how much ground he holds. **Technique** is the little things: it lifts his power, speed and agility toward what a better man would show, so good technique makes up for what the body lacks. And every player has a number in each of the ten **matchup types**: the offence's **ball carrying**, **passing**, **route running**, **pass protection** and **run blocking**; the defence's **tackling**, **pass rushing**, **route covering**, **pushing the pocket** and **getting off blocks** (made of his numbers and how much his position trains each; the offence is better at its own, the defence at its; anyone can be in any). In a matchup a man's number for a move is the move's number times his number in the type he brings to it. | Auto |
| GM-2 | **A shoot** is played as Prize Packing's is (Stage 2): the **aggressors pick a move** and the **readers guess** it at once. Each picks one of his options at random, every one as likely (MX-7; the owner, 25 December: no lean on the pick). **Read wrong**: the move goes through **only if the aggressors' number in it beats the readers'** (by a roll weighted to the gap); else it is lost. **Read right**: the readers **hold** it, or, one on one, now and then **reverse** it through the **opposite** move: technique is answered by speed and speed by technique, power by agility and agility by power. | Auto |
| GM-3 | **What a shoot is worth is ground**, by the numbers in the move, not a count of shoots to win. In a contact (a block, a rush, a tackle, the rush on the passer) one man wants past and the others hold him. **Won with power**, he drives them (the pile, the pocket, the line moves); **with speed**, he gets along past them; **with agility**, he gets beside them; **with technique**, some of each. The loser gives up less of it by his own numbers: by **power** against power (a strong man loses little ground, or none, when he loses a shoot), by **speed** against speed (he keeps up), by **agility** against agility (he mirrors). A holder who reads the move squares up again. A man **past** the one holding him, along or beside, is free. A won route is **separation**, and a cover left behind closes it again by how much quicker he is, so the quicker man is on the next shoot sooner. | Auto |
| GM-4 | **Who is the aggressor**, by the situation: on a **run** the blockers; on a **pass** the rushers against the protection; a **receiver** against his cover; **the tacklers** against the ball carrier; the **rushers** against the quarterback; the **defender at the catch point** against the receiver; on a **return** the same as a run. | Auto |
| GM-5 | **Numbers**: a matchup can be one on one, two on one, or more (a double team, a gang tackle, two rushers on the quarterback). A man joins a matchup going on near him on the side his job puts him (a blocker helping, a pursuer arriving at a wrapped-up runner, a second rusher getting home) and leaves it when his job moves on (the second man of a combo block climbing to a backer). Each shoot everyone picks or reads: a side's number in the move is its best man's and a part of each other's, and two men hold more ground than one. **The one against the many**: if all of the many took the same move and the one took its opposite, he goes through them. | Auto · Report |

### Who meets whom

| ID | Requirement | Check |
| --- | --- | --- |
| GM-6 | **Before the snap**, the play's assignments make the first matchups: each blocker his man (or a double, or the second level), each rusher his gap, each defender in man coverage his receiver, the zones their areas. **During the play** new ones form as the play breaks down: a man who wins is **free** and goes on to his next job (a lineman who drives his man climbs to a **linebacker**; a rusher who beats his block goes for the quarterback; a defender who sheds a block gets a **free look at the runner**); anyone free who reaches the ball carrier is a tackler; a free blocker in front of the runner takes the nearest defender coming at him; a zone defender takes the receiver who comes into his area. | Auto |
| GM-7 | **Nobody stands around**: every player does his job until the whistle, and changes it as the play breaks down: blockers sustain or climb, the beaten chase, defenders pursue to where they can cut the runner off (the slower are left behind), receivers on a broken play come back to the quarterback or cross the field, and on a **turnover** every defender becomes a blocker or the runner and every offensive player a tackler, until the ball is down. | Auto · Lab |
| GM-8 | **A blocker beaten after the defender reversed** him gets the defender to the ball carrier at once (a tackle matchup); beaten without a reversal, the defender is past but must still catch the runner, at his own speed. | Auto |

### The ball carrier and the tackle

| ID | Requirement | Check |
| --- | --- | --- |
| GM-9 | **The runner** follows his play's path to its hole, reads his blocks (the side with fewer free defenders ahead, a cutback when the play side fills), and goes downfield. Anyone can carry it: backs, receivers, tight ends, the quarterback, a lineman who picks up a fumble, a kicker; each with his own numbers. | Auto |
| GM-10 | **The tackle** is the tacklers' move: a **big hit** (power: he is driven back, the ball knocked loose sometimes), a **diving tackle** (speed: at his legs), a **strip** (agility: the ball punched out) or a **sure tackle** (technique: wrapped up). The runner reads it with a **stiff arm** (power), a **sprint** (speed), a **spin** (agility) or a **cut** (technique). A tackle that wins puts him down, falling forward by his power against theirs; read right, he can turn it round and go through, the tackler left on the grass or turning; in between he is **wrapped up and still going**, the pile moving by power, a shoot at a time, while more tacklers join. **A run** mostly gains **3 to 5 yards**; under that is a bad one, over 10 a big one. | Auto · Report |
| GM-11 | **A loose ball** bounces; the nearest of each side go for it, and if two arrive together a scramble (power and agility) decides it. The side that comes up with it runs with it. | Auto |

### The pass

| ID | Requirement | Check |
| --- | --- | --- |
| GM-12 | **The protection**: the line (and a back or tight end the play keeps in) against the rush; a rusher who wins, or is not picked up, comes free at the quarterback. | Auto |
| GM-13 | **The quarterback's reads and the rush on him**: each pass play has a **first and a second read** (a quick game reads them early; a deep one later, after a longer drop). At each, he looks at his man: **open** (his route won its ground, or no defender near him in a zone) and he throws; covered, he may **pump fake** at the cover first (GM-20). **The rush on him is one matchup**, however many get there: the rushers against his passing. They win it and he is **sacked**, all of them going down on him together. With one man's hand on him he can still get rid of it to an open man; with two or more on him there is no throw: he goes down unless he wins it. He reads it and **steps up**, or turns it round and **escapes**: then he is **on the move**, away from the nearest man after him; behind the line he can still throw (the receivers coming back to him and crossing); with room, or once past the line, he **tucks it and runs**; out of the pocket with a man about to hit him and no one open, he **throws it away** rather than take the sack. On a **screen** he backs away from the back's side once set, drawing the rush on past him before he lofts it over them. **Both reads covered** and no rush on him, the play breaks down the same way: he slides in the pocket and resets, runs if there is room, throws to whoever comes open, or throws it away. **A quarterback running past the line slides** when a tackler is near: the ball is down where he started the slide. | Auto · Report |
| GM-14 | **Routes against coverage**: a receiver plays his cover at the **release** and at each **break**; won, he has the separation his move gets him; read right, the defender stays on him; reversed, the defender is **under the route**; a cover behind closes the gap again by how much quicker he is. **The catch is positional**: a defender **at the receiver** as the ball comes plays the ball, the defender now the aggressor (a break-up, a pick, a hit); one **a few yards off** must first **win the gap**, a shoot whose ground has to cover the distance, to get a hand in; nobody near, the receiver's hands decide. **A throw off target** (GM-28) comes down away from him; he sees it and goes to it, slowing, turning back or stretching out, and gets to it only by **beating the throw**: a shoot of his route running against the passer's passing, worth the ground his move gets him. Beaten, it is on the grass, or batted up for a pick. | Auto · Report |
| GM-15 | **Linebackers** cover the middle: the tight end and the backs coming out; against a run they fill, but a lineman who has won up front climbs to them and a linebacker must win that matchup to make the tackle. | Auto |

### The plays

Every team can run every play (more to come). Each run and each pass concept is a set of jobs for the eleven; the play
action fake pulls the backers up as a run for a moment.

| Play | What it is |
| --- | --- |
| **Dive** / **Dive counter** | Behind the centre; the counter steps the other way first |
| **Off tackle** / **Off tackle counter** | Between the guard and the tackle |
| **Sweep** (a toss) / **Sweep counter** | Around the tackle and the tight end |
| **Quick** | Three-step: slants and a flat; five protect |
| **Stick** | A tight end's stick and a flat, a back checking down; five protect |
| **Mesh** | Two crossers under, a corner over the top; five protect |
| **Smash** | A hitch outside and a corner behind it; six protect |
| **Verticals** | Four go routes from a deep drop; six protect |
| **Play action shot** | A fake to the back, a post and a deep cross; seven protect |
| **Screen** | The line lets the rush through, the back slips out behind a wall of blockers |

| ID | Requirement | Check |
| --- | --- | --- |
| GM-16 | The offence's call (GR-3) picks one of the plays; the defence's call (GR-4) sets its front and coverage: **stack the box** (eight up, man behind), **zone** (four under, two deep), **man** (man under, one deep), **blitz** (a linebacker or safety rushes; man behind with no help), **prevent** (deep zones). The read table (GR-5) is now what the play's matchups make of the call, not a lean added on. | Auto · Report |
| GM-17 | **Flags from the matchups** (GR-10): a lineman beaten in a step may **hold** to save it (more for the tired, the frustrated and the undisciplined; seen and called or not); a defender beaten at the catch point may **interfere**; a rusher who wins late on the quarterback may **rough** him; a big hit may take **the face mask**. | Auto · Report |
| GM-19 | **The kicks are the same** (GR-2, GR-12): a return is played by the same matchups from the catch. The returner's ball carrying against the cover's tackling; the return unit's run blocking against the cover unit getting off blocks. Where everyone is when he catches it follows the kick: a kickoff's by the kickoff rule (the cover at the receiving side's 40, the blockers in the setup zone, nobody moving till it comes down); a punt's with the gunners on him and the rest coming down the field among the blockers. A fumble on a return is a loose ball like any other. | Auto · Report |
| GM-20 | **Reads at a distance**: before any contact, a man's intent meets another's. The offence's man is coming to **block**, running his **route**, **faking the handoff** (or taking the fake), **pump faking**, or **getting out of the pocket**; the defender is **rushing**, **covering**, in **run support**, **spying the passer**, or **staying on top** of the deep routes. Where the two are toward each other it is a **check**, a shoot between the two intents: the offence's man wins it and the defender **bites** (plays the fake a while: a backer up toward the line on play action, a step the wrong way on a counter, a deep safety down on a stem, a cover off his man on a pump fake, a spy frozen as the passer gets out); the defender reads it and is **on it at once** (a backer fitting the run straight away, a blitzer by the back who came to pick him up). Where they are not toward each other, each goes on with his own next job (the back with no blitzer to pick up goes out into his route; a spy with no scramble holds his place). | Auto · Report |
| GM-21 | **Aggressive or elusive**, offence and defence alike: an aggressive man does not avoid a matchup on the way to where he is going (he takes on the blocker, runs at the tackler, bull rushes); an elusive one goes round it (round the block, round the double team, wide of the tackler, round the protector) if he is quicker than the other man can turn, and less easily if the other man has come for him. Neither is always the better: an elusive man who cannot get round still has to win the matchup, and the long way round is longer. Each man is one or the other by his position, his agility against his power, and himself; it decides whether he goes round or takes the matchup on, not what he picks in it (the pick is even, MX-7). | Auto · Report |
| GM-22 | **Help and the green dog**: the deep safety on the side of the offence's best receiver (by his route running) usually **shades over him**, taking him first when he comes into the deep area (double coverage: his man under, the safety over; the other side thinner). A defender in **man coverage whose man stays in to block** (a back or tight end in protection) may read it and **come after the passer himself** (the green dog); on a screen, where the line lets the rush through, nearly always. A man-coverage defender whose man comes at him to block (a receiver on a screen or a run) stays over the top of him and is run off with him, rather than running up into him. | Auto · Report |
| GM-23 | **The hot read**: against a blitz the passer who saw it coming at the line (GK-10: the centre reading the blitzer, or the passer turning round the defence's look) throws early: his first read breaks off short (a slant) into the space the blitzer left, and the ball comes out before the extra man gets home. | Auto · Report |
| GM-24 | **A hat on top, the edges kept, the backers spread**: a deep defender bails as the play goes and keeps a cushion over the deepest receiver in his half of the field (the whole of it, if he is the only one deep), whoever is deepest there, so the deep routes push the coverage back and open the ground underneath. In a zone the outside backers take the curl and flat areas well out from the ball (about eleven yards either side) and the middle backer the hook, rather than three in the middle. On a run round the end the corner and the outside backer on that side stay outside the runner (an angle from the outside in) until they are on him, turning him back inside; past the line, the sideline keeps the edge. | Auto · Report |
| GM-25 | **The ball is the target**: once it is thrown the ball goes where it was thrown, it does not follow the receiver: he goes to it (whatever he was doing), and if he has to slow up, wait or come back for it the cover gets there. The cover reads the passer at a distance (his eyes, his shoulders, the ball coming out: his passing against the man's covering): read, the man breaks as the ball leaves the hand to where it is going; looked off, he breaks a beat late; else he breaks when he sees it in the air. A receiver short of where even a good throw comes down has to beat the throw to it. **At the catch point** the cover is the aggressor (one man, or two: a double): won by the cover, he is at the ball first and his catch is a second shoot (GM-28): won, a pick, else the pass is defensed; held, the catch is made and he is hit as it comes in; nothing in it, the catch with the cover on him; turned round by the receiver, the catch and the man beaten. In a zone an underneath man carries a vertical out of his area up to the deep help unless someone comes in under him. | Auto · Report |
| GM-26 | **Each at the pace his job wants**: the ball carrier, a rush, a route, a pursuit, the man the ball is thrown to and anyone chasing the ball go flat out; a zone man with nobody in his area, a man sat where he should be, and after the throw the passer and the receivers it is not to move by how far they have to go, easing as they get there (tuner *Easing*), each a man of his own pace. | Auto |
| GM-27 | **The ball as a ball, thrown and loose**: a pass is thrown to where the receiver will be (along the rest of his route at his pace, on past its end on a vertical) and is in the air as long as the distance takes; its arc is gravity's, as high as its time in the air makes it. Where it comes down against the receiver is what decides the catch: on him, the catch (or the cover at the catch point, GM-25); **off him** (deeper, shorter, or to one side), the side it is off to may be a defender's: a defender on that side near where it comes down **turns from covering to catching**, his catch against the receiver making a play on it in defence (a shoot, GM-28); with nobody on that side, the receiver has to beat the throw to it (GM-14). **A loose ball** (a fumble) goes as a football does on grass: in the air under gravity, then off the ground at an angle (its points), lower each bounce, skidding and rolling to a stop; nobody can pick it up while it is bouncing high, and out of bounds it is dead. **An incompletion** comes down the same way, rolls to a stop, and the nearer sideline judge jogs over and picks it up. | Auto · Lab |
| GM-28 | **Outcomes are shoots, not odds**: every step of a pass is a shoot between the men in it, and a harder catch is just more shoots to win; there is no on-target rate, pick rate, drop rate or caught-and-hit rate to tune. **The throw**: the passer's placement (his move: out in front, speed; at the body, power; inside, agility; outside, technique) against the receiver expecting it. Read: on the money; turned round: thrown him open, away from the cover; not read and the throw won: a good ball all the same; **nothing in it** (the common miss, the even roll): it is off him the way the placement went (over him, short of him, inside, outside) by the ground he makes in the part of the air time it was out by, so a deep ball misses by more. Hurried (a man within reach), first the rush against his passing: lost, it is off, any way. **Off him with a defender on that side**: the receiver going back for it against the defender reading it: won, he is there first and still has to make the adjustment; nothing in it, it falls between them; read, the defender knocks it away; turned round, the defender has gone from covering to catching, a pick. **The adjustment** (nobody there, or he beat the man to it): his route running against the throw: won or nothing in it, he gets there if his move covers the ground; read, it beats him to the grass; turned round, it comes off his hands, up for a man near. **A defender's catch** (at the catch point, off a tip, under a heave) is always two shoots won: getting to the ball, then his catch against the man it was meant for. Measured (60 matches): about a third of throws off target before the adjustments, completions 59%, interceptions about 3% of throws. | Auto · Report |
| GM-28f | **Throwing on the move** (the owner, 30–31 December): a passer moving as he lets it go can't set his feet, so the throw's **outcomes** go less his way. Nothing modifies his numbers: moving at `moveAt` (tuner, 1 yard a second, drifting and up) or faster, his placement is the **`placeMove`** table instead of `place`. It has the same plays and counters, but the fastball and the touch can't be put there off moving feet (their wins become escapes), and the lead and the back shoulder are read once more (an escape becomes a counter). Set: 2 wins, 8 escapes, 6 counters in 16; on the move: 0, 8, 8. How good or bad the throw then is (how far off, how near the cover, its pace) comes from the result and his numbers in it, as any throw's does: a bad throw is as bad as the man throwing it. Each throw records his speed and whether he was moving (`thr.mv`, `thr.moving`). He can't throw from past the line, or once he has become a runner (GM-13l). *(The first version, 30 December, lowered his numbers by his speed: a modifier outside the matchup, against MX-12; withdrawn.)* | Auto |
| GM-28g | **Set the feet** (the owner, 31 December): readying a throw, the passer **plants first**: he means to stop where he is, and he comes to a stop through the motion model's plant (GM-40) with his **running** skill's body (footwork is movement, in the pocket or out of it). The ball goes when his wind-up is done **and** he is set (under `moveAt`). Ready but still moving, he **checks the pocket**: if a man in his feel (PE-2's area) would be on him before he could be set (his speed over his plant), he lets it go as he is, on the move. Out of the pocket the same: nobody on him before he could be set, he plants and throws; else he throws on the run (and a throw his duress read makes now, GM-13g, goes as he is). **Throwing on the move** (`placeMove`, GM-28f) brings his passing and running together (`throwOnRun`: each trait the geometric mean of the two), so a good passer who runs well throws on the run best, either one poor pulls it down, and a poor passer on the move is worst. Each throw records whether he planted (`thr.planted`). | Auto |
| GM-29 | **A shoot before the snap** is played by the same rule as a matchup's one on one (GM-2), each man by his numbers in the type he brings to it (the passer's passing against the look's covering; the centre's protecting against the blitzer's rushing; a receiver's route running against his cover's covering; the line's blocking against the middle backer's tackling), so the reads at the line (GK-10) are the players', not the tuner's. What they make goes into the snap: where each man lined up and who is moving, the play's side, drop and routes, who stays in to block, the hot read, who is not set. | Auto |
| GM-30 | **Bodies**: nobody goes through anybody. Team-mates keep a body's room between them (tuner *Team-mates keep apart*), the one going somewhere sliding round the one stood or in a matchup, and steering round him on the way (a defender round the blockers he is not going for, a receiver round the rush; a blocker takes on whoever comes; the turn as quick as his agility lets him, so a man trying to get round can still be caught). **Two from opposite sides who touch** (tuner *Bodies touch at*) are in a matchup whether they meant it or not, each by the same shoot: one already in a matchup brings the other into it on his own side (the double-team rule: a double team, a man helping on the pile, up to three a side); a route runner and a man who is not his cover hand-fight (won, through; lost, knocked off his line; read and turned, knocked off his feet a moment); a blocker and a defender are a block, picked up or run into; **both going at each other** (each faster than *Rams: going at*) is a collision of rams, both leaning on power, both jolted back off the hit. **A runner run into a man in a block** is a tackle with the blocker on the runner's side, each of them in the shoot. A tackle that wins with power is a hard hit that throws the runner back, but **the ball is spotted at his forward progress**; wrapped and going down he falls forward (the yards added); turned round he breaks it and runs free until the next man gets to him. A pile that has stopped going forward (tuner *Pile whistled dead after*, a second and a half) is whistled dead, the ball at his forward progress. In the picture the men in a matchup together are **one group**: eased into touching over a quarter of a second as they meet, facing each other, drawn together (the far one first), and eased apart as they part. | Auto · Lab |
| GM-31 | **Each man's rings and timing are his own**, never one figure for every player. **His body** (how much of him there is to run into: bigger with power); **his reach** (his arms and the lunge, longer the harder he is coming at the man he is reaching for); **his look** (how far he reads the play: by his technique, narrowing as he goes faster, so a passer on the move sees only what is near him and a cover flat out reads less); **his leap** (how much further he gets to a ball in the air going up for it: agility). **When two meet**: both going at each other, as their reaches touch (so a collision at speed starts before they hit, and its picture has time to play); one going for the other, as his reach touches the other's body; neither, as their bodies do. Two going at each other hard enough that their lunges together are longer than their arms are **rams**. **Timing** comes from the motions: the next shoot of a matchup as soon as both men's motions are through (the kind's motion as a middling man makes it, quicker for men good in the move, slower for men poor in it); how quickly a man reacts (technique and agility: breaking on a throw, reading the run, a back checking for the blitz before he goes out, a man whose man stays in to block coming after the passer); how long a man is out of it when beaten or bitten (his reaction and his turn); a man is free of a block when he is out of the holder's reach (along past his arms, or beside them); the second man of a double comes off it once the first has his man; a passer throws it away as long after his reads as his own clock runs; a cover goes for a ball in the air if he can get there before it comes down. The tuner keeps none of these: what is left of it is the rules, the calls and the sizes of the moves. | Auto |
| GM-32 | **Every action by the four, matchup or not**: **speed** is how much ground it makes (a run, a route, a pursuit, the ground a won shoot gets); **power** is how well it holds at the point of contact, so what a man does is not undone by a man weaker in it (a catch made when the cover gets there first, a throw got away true with a man on him, a tackle wrapped that the runner cannot break, the ball kept in a tackle): his power as his technique gets it out of him, against the other man's; **agility** is turning one momentum into another: pulling up, going back, cutting, and going up for a ball behind him or across him (a leap on to a ball ahead of him is speed's); **technique** lifts the other three (GM-1). | Auto |
| GM-33 | **The passer in the pocket** faces down the field with the ball up in both hands at his chest, ready to throw, whichever way his feet go (the drop, a slide, a step up). Set, he moves in the pocket away from the men closing on him (a step up from the edge rush, a slide away from a man pushing the pocket in), never far from his spot. **One thing a beat**: he cannot read a route and the rush at once, so a man closing on him as a read comes up takes that beat (his rush against the passer): won, the rush lands (the rush on him, GM-13); nothing in it, the read is gone and he is on to the next; read, he reads it with the man on him (a worse throw); turned round, he steps away from it and reads clean. | Auto · Lab |
| GM-34 | **A collision nobody meant**: two going after different things (team-mates as often as not), neither going for the other nor reading him to avoid him, coming together. Nobody is the aggressor: both pick at once and what comes of it is the same for both. Opposite picks, they slide round each other and lose nothing; the same pick, they hit square and are knocked off their feet if they came together hard (time on the grass to get up), else stumbled; anything else, stumbled (slowed or stopped, getting going again). The man with the ball, or the passer with it, is only ever stumbled by one of his own. | Auto · Lab |
| GM-18 | **The picture plays the play**: every player is drawn where the engine had him, every tenth of a second, in the pose of what he was doing (in his stance, driving, engaged and leaning, beaten and turning, running, cutting, spinning, diving, wrapped, on the ground), so what is seen is what happened. | Auto · Lab |

## Stage 24 — The situation

Both sides read the situation before every snap. **The offence controls the clock; the defence controls the down and
distance.** What either calls, and how its players play the snap, follows from the down and distance, the field, the
score and the time (`situ()` in js/sport/gridiron.js).

| ID | Requirement | Check |
| --- | --- | --- |
| GK-1 | The offence's call (GR-3) is a **run or a pass by the situation's lean**, then which: deep where the field gives it room, short and sure where a first down matters more than a big play, runs where the field is short. **Play action** where a run is expected; a **screen** where the rush is coming; a **draw** (an inside run that looks like a pass, the handoff late, the rush gone by) on a passing down. A defence playing the situation is open to the play that goes against it. | Auto · Report |
| GK-2 | ~~**Down and distance**: 1st down, a run at 10 or less to go, a pass at 15 or more; 2nd, a run at 7 or less, a pass at 10 or more; 3rd, a run at 1, a pass at 3 or more; in between, a balance. 4th: a punt (or a field goal in range) unless the situation weighs toward a play (GR-8), then as 3rd.~~ (withdrawn 10 December: no runs-to-passes rule by the down; the report prints the split, GK-40 … GK-43) | Report |
| GK-3 | ~~**The field**: on its own goal line the offence runs for breathing room (no deep shots, and a punt from there gives the punter no room: he kicks sooner, the rush is on him sooner, and a block there is in the end zone, a touchdown or a safety); from its 10 to its 40 passing is a good option, deep too (the defence has to respect it, the punt is safe); around midfield the passing is short and sure, to get into field-goal range; past the other 40, and in the red zone, more runs.~~ (withdrawn 10 December with GK-2: the field is in what each side expects and what works there, GK-40 … GK-43; only the red zone's no-room rule stands, GK-44) | Report |
| GK-4 | **The score**: behind by the margin, the offence passes at a high rate; a big lead, it runs a lot more. Third and long for an offence that does not need to press (13 or more ahead, and not an aggressive team) is conceded: a run and a punt rather than a pass into a defence pinning its ears back. | Auto · Report |
| GK-5 | **The defence controls the down and distance**: expecting a pass, it pins its ears back (zone behind, the blitz); expecting a run, it stacks the box; at the goal line, the box and man; ahead late, it keeps everything in front (prevent: deep zones, no big play, no first down); behind late, everyone up. | Auto · Report |
| GK-6 | **The time**: ahead late, the offence runs, **stays in bounds**, bleeds the play clock and goes for first downs, and its defence keeps the other side in bounds and in front. Behind late, the offence goes deep and **gets out of bounds** (a runner goes for the sideline rather than into a tackle), hurries, and uses its timeouts after a big first down or to set up the winning field goal; its defence pushes runners out (going for the ball by a lean on the tackler's pick is withdrawn: picks are even, MX-7), and keeps the runs short so a conversion is harder. | Auto · Report |
| GK-7 | **The check at the line** (GR-3, GK-10): the passer checks out of a call that will not work against what he **thinks** the defence is (what he read of its look, or of the coverage a shift or motion showed; a look sold to him is a wrong idea, and he checks on that), to a play rolled by how it reads against it: mostly a run for a run and a pass for a pass (the down and distance still count). The defence, reading his calls, may check again to meet the new one, and he again, while the play clock lasts. The broadcast calls each (*Hale checks out of it at the line*; *Bruno checks the defence into something else*), the man who made it up out of his stance pointing. | Auto · Lab |
| GK-8 | **The spike**: a side chasing the clock late (behind, or the end of the half) with the clock running and no timeout left, on first or second down, snaps it and throws it straight into the ground: an incompletion, the down spent, the clock stopped. | Auto · Lab |
| GK-9 | **The last play of a half** (a few seconds left): in field-goal range, the kick on any down (to win, to tie, or for three at the half); out of range and needing a touchdown (or at the half with nothing to lose), **the heave**: everyone to the end zone, the prevent sitting back on the goal line, one long throw up for grabs among them. The nearest receiver goes up for it against whoever is round him, and every other defender under it goes up for it against him too (a shoot each: his going up beating the receiver's bats it down): from midfield it is a long shot, scored about once in a hundred (the owner, 10 December: every man in the crowd up for it his own, MX-10b). | Auto · Report · Lab |
| GK-10 | **The game at the line**: the call is the play caller's roll of each of its parts by the situation (under centre or the shotgun; a run's lane and its side, more often to the wide side of the field, a counter, the draw; a pass's concept, its drop a step shorter or longer, each receiver's route but the reads' rolled among the routes that go as deep), and from the set to the snap both sides read and answer one another, **a shoot at a time, no odds**. Set, the defence shows a look (the free safety creeping down and back, against the passer reading it): read, he knows the call; turned round, he also sees where a blitz comes from; sold, he takes it for another; nothing in it, he cannot tell. **The centre** reads the front (the blitzer against his protecting): read, he slides the protection to it (a back or the end kept in) and the passer has his hot read (GM-23). **The middle backer** reads the offence's tells (the line's stances): read, the defence knows run or pass and may check to meet it; turned round, the play itself. Then, while there is time, **one man at a time** (a back, a receiver or the end, never a lineman) **shifts**, against the man across from him: a man coverage goes with him and shows man, a zone passes him on and shows zone; read, the defence hides which (turned round, it shows the other); beaten, his man is not set at the snap. The checks (GK-7) go back and forth. Last, a man may go **in motion**, going across at the snap (a running start, no jam at the line). Without a huddle (GK-11) the snap may catch the defence before it is set (the passer against the middle backer): beaten, two of the back seven still getting set at the snap; nothing in it, one. | Auto · Lab |
| GK-11 | **The tempo** is the offence's: with a huddle it breaks with about **20 on the play clock** (tuner *Huddle breaks at*, give or take three), walks up and sets, and the game at the line (GK-10) fills the rest, the snap in its last seconds; ahead late, the snap at its last second (GK-6); the two-minute drill and a side whose plays are going nowhere (each play in a row gone nowhere makes it likelier, a roll of the situation) go **no huddle**: set at the line some nine seconds after the play, the ball snapped with most of the play clock left, to catch the defence. | Auto · Report |

## Stage 22 — The broadcast

| ID | Requirement | Check |
| --- | --- | --- |
| GB-1 | **The main camera**: high in the home stands at the 50, looking across the field, and **following the ball loosely** (as DribbleHoops' DB-1): where it looks along the field trails the ball (where the ball has been over the last second and a bit, averaged) with **give either side** (*7 yards*) before it is pulled along, so a handoff or a short pass does not move the picture and a run up the field does; across the field it aims at the ball the same way, so a play by the far sideline sits in the middle of the picture, not under the score bar. It follows the ball **all the way to the pylon and into the end zone's back corners**, opening out a little there so the sideline and the end line both stay in the picture. Between plays it rests on the line of scrimmage. Never a jolt: no frame jumps but a cut. **Framed round the graphics as a network frames it**: the play round the ball (a run out of bounds, a catch in the corner of the end zone) is kept clear of the score bar and the call's strip, and the ball never at the picture's side edge: the camera aims across far enough to put the near sideline above the strip, and leads a play running away from its follow back in from the edge. | Auto · Lab |
| GB-2 | **Between plays**, the director cuts: **the huddle** (the quarterback calling it, the others bent in round him), **the sideline** (the play caller on his headset, the coordinator with the call sheet over his mouth), then back to the main camera as they **line up** (the line down in its stance, the quarterback under centre or in the shotgun, the receivers split out, the defence across from them, the safeties deep), the quarterback calling it, the **hike**. | Auto (order) · Lab |
| GB-3 | **The play on screen**: every play is shown **to its end** (the run, the return, the ball on the ground, and a moment after). Everyone moves as the play is called: the line drives or drops, the back takes the handoff and finds the hole, the receivers run their routes, the defence closes; the ball carrier's path is the one the conflicts made. Each runner's stride turns over with **the distance he has come**, never the clock, so the legs never jump when the pace changes; slow, he walks; still, he stands. **The tackle**: the man who makes it closes, launches the last stride off his feet, wraps the runner and the two go down together (the runner tumbling over, then flat on the grass, the tackler on top of him), the nearest two piling in; up on a knee a couple of seconds later. A missed tackle leaves its man on the grass or grasping. **A score is run in**: the scorer carries on into the end zone at the pace he crossed the line, the chasers with him, and only then the arms go up; with a man on him as he gets there he dives over the line. **A gang tackle or a gang sack** goes down as one pile: everyone who had him dives in on him together. **The ball** is a ball: a long leather shape with its laces along one side, in a dark edge, never smaller than a few pixels; **thrown, it spirals** (its point along its flight, the laces round and round); **kicked or punted, it turns end over end**; carried, it lies along the forearm; down, on its side; on the tee, stood up. It is drawn **in its place among the players**, not over them; in the air it grows with its height as it comes up toward the lens and throws a shadow on the grass, so a pass's arc reads. **The man with it carries it**: one arm tucked across his chest with the ball in its hand (the passer before the throw, the runner, the catcher, whoever picked it up), so a man running with the ball looks it against a man running without it. The call names the tackler (*Bruno for 6, brought down by Rook*; *Big hit!* for a loss). | Auto (paths, every play to its end) · Lab |
| GB-4 | **Replays** after most plays that matter (a gain of 15 or more, a score, a sack, a turnover, a big hit, a fourth down), marked Replay, from **the end zone camera** (behind the end line, up high, looking up the field, sliding across with the ball as far as the pylons and wide enough to keep the back corner and the sideline in the picture) while the sides get back to the huddle. | Auto (order) · Lab |
| GB-4b | **After every play, something.** Each play has a worth (`playValue`: a score 10, a takeaway or a safety 9, a stop on fourth down or a gain of 25 7, a sack 6, a gain of 15 5, a first down 3, a loss or a pass broken up 2). One worth `REPLAY_BAR` (5) and up is shown again at speed from the end zone, then **its moment slowed** (0.4: the catch, the pick, the strip, the sack, the score, the tackle that ended it) from **a camera at the field's level** on the sideline, marked *Slow mo*. After a lesser play, while the sides walk back: **a recent play that was worth it** (`EARLIER_BAR` 6 and up, aired in the last four minutes, each once) again from the field's level, marked *Earlier*, with its call; or, with less time, **a cut away**: the stand, or the other side's caller. | Auto (tests/gridiron.mjs GB-4b) · Lab |
| GB-5 | **The kicks**: the kickoff from the main camera, wide, the two lines and the landing zone; a field goal and the extra point from behind the holder, the ball up through the uprights (or wide); a punt from the main camera, wide, following the ball down the field. The kickoff ball stands on its tee until the kicker gets to it. | Lab |
| GB-6 | **Scores**: a touchdown, the crowd up, the scorer's celebration in the end zone with his teammates, the home crowd louder for the home side's; the call; the replay; then the try. A takeaway or a stop on defence: the home crowd up for its side's. | Auto (order) · Lab |
| GB-7 | **The score bar**: the two sides and their scores (the visitors first, as football's are), the quarter and the game clock, **the down and distance** (*3RD & 4*), each side's timeouts left, a dot by the side with the ball, and **the play clock** in its own box at the bar's end, counting down to the snap (lit for the last five). **Both clocks run fluidly**: the huddle and the line-up are the last seconds before the snap, so through them the play clock counts down to its number at the snap and the game clock (when it was running) counts down at the real rate; through a play the game clock runs with it. The clock never runs backwards; it jumps only at a cut. A flag on the play shows *FLAG*. | Auto · Lab |
| GB-8 | **Calls** along the bottom for the moments: the play (*Hale runs it in for the touchdown*, *Sacked by Bruno*, *Intercepted by Dash*, *Fumble! Recovered by …*), the flags (*Holding, offence, 10 yards*), the kicks, the timeouts, the two-minute warning, the end of each quarter. | Auto (messages) · Lab |
| GB-9 | **The pre-game**: a commercial break; the two teams and their records at the home team's stadium; the teams run out; the coin toss at midfield (the captains and the referee, the call, the toss); the opening kickoff. | Auto (order) · Lab |
| GB-10 | **Half time**, in parts with whole breaks between them (BC-26): the teams to the locker rooms (*making corrections*); a break; the announcers at the desk with the first half's numbers and **the fan field goal** (a fan in the home jersey kicks for a prize: good or not); a break; **the mascot race** (a fan against the mascot in its costume and **the live beast it is dressed as**, down the sideline; who wins); then the second half's kickoff. | Auto (order) · Lab |
| GB-16 | **The breaks** (docs/SPORTS-TV.md BC-26): every commercial break is a whole one, the card and three spots, and **the game waits for it**, coming back where it left. Breaks come only in Grid Iron's windows: **after a score** (before the kickoff), **after a punt** is returned, **a timeout**, **an injury** (the man down, the break, then helped off), **the two-minute warning** and **the end of the first and third quarters**; a window is taken only when enough of the game has aired since the last break (tuner *Breaks: at least this apart*, 210 seconds; the injury, the warning and the quarter's end 100), else it goes by. Before the game and in the half-time show, always. No spot twice in a break, nor again until the rest of the reel has aired. | Auto |
| GB-17 | **Between plays, as it passes**: when the same side snaps again and nothing comes between, the time from the end of one play to the next snap is shown as it passes (tuner *Between plays shown*, all of it by default). The play ends and settles (the pile getting up, a man who made a big play celebrating, two who finished in each other's faces giving each other a shove); the offence walks back to its huddle eight yards behind the ball and the defence to its own side, each going round anyone in his way, never through him; on a long wait the director cuts to the callers on the sidelines; the huddle (close); the break with about 20 on the play clock (GK-11), and the walk up to the line, everyone set on his mark; then **the game at the line** as it happens (GK-10), on the main camera: the free safety creeping down and back, a man shifting along the line or going in motion (his man going with him when it is man), the passer, the centre or the middle backer up out of his stance pointing out a check, each with its call along the bottom; the snap before the play clock runs out. The game clock runs through it all if it was running (a tackle in bounds) and stands if it stopped (an incompletion, out of bounds, a score, a change of possession); the play clock counts down from 40 at the end of the play to the snap. | Auto (the clocks, the order) · Lab |
| GB-18 | **The officials where the crew stands**: the referee (the white cap) ten yards and more behind the quarterback and off to his side, the umpire behind the defensive line, a judge on each sideline on the line of scrimmage and the back judge deep. In the play the sideline judges run along their lines with the ball; when it is down the judge on the nearer side runs in to where it stopped and marks it, an arm out at the spot, so where the ball got is plain to see before the chains decide it. | Lab |
| GB-11 | **The end**: the final whistle, the winners celebrating, the coaches meeting at midfield; the announcers with the result and the numbers; then the post-game show (docs/HIGHLIGHTS.md). | Auto (order) · Lab |
| GB-12 | **The stats** the broadcast keeps (shown at half time and at the end): total yards, passing and rushing, first downs, third-down conversions, turnovers, sacks, penalties and yards, time of possession. | Auto · Lab |
| GB-13 | **The studio show** before a bet, as the other team sports': highlights from games around the league (touchdowns, picks, sacks, long field goals), the announcers at the desk, the commercials, round and round. | Auto · Lab |
| GB-14 | **The crowd** cheers its side's moments: **touchdowns** loudest, then **takeaways**, **defensive stops** (a three and out, a stop on fourth down, a sack) and a long drive; and boos the visitors' and the flags against the home side. | Lab |
| GB-15 | A game runs some 70 minutes on screen (the time between plays shown as it passes, GB-17) with its breaks (about 8 breaks, 5 minutes of them; the clock between plays is not all shown: the huddle, the line-up and every play to its end are; the rest is cut). Nobody has to watch it all: play a table and the ticket settles after it. The length is what the show comes to, **not a requirement** (docs/SPORTS-TV.md): it can run as long as a real broadcast of the sport. | Auto · Report |


## Stage 25 — The 7 December list

Each built from the list of 7 December 2026 (its item number in brackets).

| ID | Requirement | Check |
| --- | --- | --- |
| GB-7a | **The bug** [2–5; 7 Dec]: the top row, each side (the visitors first) as its mark and its city's letters, its timeouts left as three marks stacked upright, its score in a box, and a little ball after the side that has it; then the quarter, and the station's sun at the end. The row under: the down and distance, the play clock in its own box (from :15 down; all the way on a no-huddle drive, lit for the last five), and the time left in the quarter under the quarter. No down on a try. | Lab |
| GK-12 | **The clock stopped, the call the one they want** [7]: they snap it once they are set, not in the play clock's last seconds as they would with it running. | Auto · Report |
| GB-20 | **The units change live** [6; 7 Dec]: before a punt or a field goal, the director cuts away while they change (the other sideline, the last play again, a break when its window is due), then back live on the main camera for the change itself: the men on the field jogging off to their sidelines, the kicking unit coming on to its marks, a man on both units walking to his new one; then up to the line and the snap. The same before a kickoff in the same quarter: the units run on to their marks. The clocks run through it all. | Lab |
| GM-35 | **After the whistle** [10]: nobody stops dead; each man still on his feet eases off from the pace he had within a second and walks, the walk back following (GB-17). | Lab |
| GB-3a | **The ball stays in the hands that have it** [16]: down with the man who has it, under him on the grass, never left in the air or through the men on him; the spot is his forward progress or where it is when he is down [17]. | Lab |
| GM-36 | **The tackle by its directions** [19]: where the tackler came from (in front, beside, behind the runner's line), high or low (a dive is low), and how fast each was going decide which way the runner goes down and who ends up over whom: high, down the way their momentum together goes (driven back head on, forward from behind, sideways off a man from the side) and stopped where he is hit; low, his legs taken and his body on over the tackler, further the faster he was; even pads head on, both fast and high, they bounce off each other. Each lies the way the tackle put him. | Lab · Report |
| GB-4c | **Replays run on past the whistle** [8] at the play's own speed to how it ended (the tackle put down); the moment slowed runs on to it too. | Auto |
| GB-4d | **At his feet** [20]: a catch on the sideline or at the back of the end zone is shown once more, slowed, tight on his feet from the grass. | Auto · Lab |
| GB-6a | **The score celebrated** [21]: the scorer his own way (arms up and a jump, the ball spiked, a finger to the sky, a flex, or a dance his team joins); the team-mates who were near run to him and gather round; wide from the end zone, then close on him; the replays, the last confirming the call; back from it, the play clock run down and the try. | Lab |
| GB-5a | **The extra point** [22] from the stands behind the net, looking back at the kicker (the line-up as before). | Lab |
| GT-6 | **The teams' marks** [23; 7 Dec]: each team's mark built from its settings in **Build → Logo maker** (the LOGOS table): a letter (the city's first) in a font (block, thin, outline, slant, small), a graphic worked into it (the mascot's part, or a star, a bolt, a stripe, a crown) and where each sits, a frame (ring, box, underline, shield), and their colours. The TV turns each colour into one of its greens by how light it is. Shown on every third board of the home stadium's wall, beside each side on the pre-game, half-time and final cards, and small in the bug. **Jackets and wallets** can wear one as their emblem (Gear maker: Team mark, in its own colours or one of the piece's). | Lab |
| GR-14a | **The returner's read** [9]: he reads where a punt is coming down (his reading: the sharper, the truer); inside his 10 he lets it go for the chance of a touchback; with the gunners on him and it no deeper than his 5 he may wave for it instead. Let go, it bounces by the punter's spin (back spin checks it up, a dead one pops up and stays, end over end it rolls on, a slice runs to the sideline), and the gunners down it before the end zone if they get to it first, else a touchback. | Auto · Report · Lab |
| GR-2c | **The kickoff held, the ball live** [15]: the ten hold their marks until the ball is down, the kicker follows through a few steps. A kick that comes down in the end zone short of the back of it is a live ball: the returner reads whether it is going out the back (harder to tell the nearer the end line) and, read wrong, looks again every moment; only a man wrong every look until the cover is there loses it (their touchdown). No odds: his reads. | Auto · Report |
| GM-12a | **The back in protection** [1]: kept in, he sets beside the passer a step up from him, takes the most dangerous loose rusher first (inside out) and meets him between him and the passer, not chasing him. | Report |
| GM-27a | **Led to full stride** [18]: a pass is thrown to where the receiver will be at his full pace on his route, so he takes it without breaking stride; never past the back of the end zone. | Auto |
| GM-37 | **A flag is thrown because an official saw it** [24]: the crew where officials stand (the referee behind and beside the passer, the umpire behind the line, a judge on each sideline, the back judge deep), each looking his way (tuner *Officials look either side*) as far as his sharpness reads (*Officials see a foul within*), and only in clear sight: no body between him and the hands, the fouler's own body hiding them as often as anyone's. Seen, he throws it by how sharp he is (*… an official with it in clear sight*). Holding is tried less often; a beaten cover may grab his man too (defensive holding), seen or not. | Auto · Report |
| GB-8a | **The booth is not a play-by-play of the line** [14]: now and then it notes the passer checking out of it, a man in motion, the defence shifting late; the details are for the picture. | Auto |
| GB-19 | **The story of the game** [13] in the quiet moments (a sideline shot, the huddle, the walk back, the crowd): before it, one side's strength against the other's (where each ranks coming in); during it, how that is going against what was expected (a strength held to nothing, a weakness running riot, a side doing what it does); late, what a side behind needs. A storyline told once, maybe twice, never straight again. | Auto · Lab |
| PG-11 | **Season totals, ranks beside them** [11, 12]: Grid Iron's numbers before a game are the season's totals (yards, sacks, picks), as football's broadcasts count them; each number with its rank right by it (*1,204 1ST*), a player's position rank beside his position (*QB 2ND*), no "of so many". | Lab |

## Stage 26 — The 8 December list

Each built from the list of 8 December 2026 (its item number in brackets).

| ID | Requirement | Check |
| --- | --- | --- |
| GM-12b | **The pocket** [5]: at the snap the five kick back into their sets, the centre a yard, the guards a little more, the tackles back and out over two (their set point by how far out they line up), and meet the rush there, each between his man and the passer, a step off him: a cup the passer stands in. The ends line up wide, outside the tackles: up the field round the outside of the man on them to the passer's depth, then they bend the corner in on him; the men inside go straight at him and push the pocket. | Lab · Report |
| GM-13b | **Out of the pocket** [5]: when the pocket caves in from the inside (a free man on him, or a block pushed back into him) and no rusher holds the edge on one side, the passer gets out that way and runs; a contained edge keeps him in. | Report |
| GM-33a | **The drop by the concept** [4]: under centre, three steps to about four and a half yards (a quick game), five to about six, seven to about seven and a half, a step either way by the call; from the gun (five yards back) a step to three more. Set, he stands in the pocket ball up, facing down the field. | Auto · Lab |
| GA-6 | **Eyes down the field** [3]: the backs and the ends in their stance face down the field, and at the snap look up it, not back at the ball, until they are on their way (their heading is then where they run); on a pass the back too. | Lab |
| GK-10b | **Motion round the back** [2]: a man in motion or shifting across the formation drops off the ball as he comes inside the ends and goes round behind the line, never through his own men, back up to his place once he is past. | Lab |
| PG-11a | **Fans' numbers** [6]: every count before a game is a whole number, the season's total (with thousands separated: *1,204*), or last season's when none have been played this one; points for and against stay *a game* (*24.3 a game*), as football's broadcasts give them. No decimal touchdowns, sacks or picks anywhere. | Auto · Lab |
| GT-3a | **Records and streaks, never form** [9]: the pre-game card gives each side's record and streak (*8-5 W3*); the league keeps each side's streak, and the House's line leans on streaks, not form. | Auto · Lab |
| TV-21a | **The Stat Network is a channel** [7, 8]: after a Grid Iron game the remote's *Stat Network* button tunes the same set to the network's pages, drawn as the set draws (its greens, its letters), and *Back to the game* returns to the broadcast where it was. Pages, stepped with ⇤ ⇥ and scrolled with ▴ ▾: the summary (score by quarter, the team stats: first downs, total yards, passing, rushing, turnovers, sacked, third downs), passing (C/ATT YDS TD INT), rushing (CAR YDS AVG TD LG), receiving (REC YDS TD LG TGT), defense (TKL SK INT FF), kicking (FG LG XP, punts and their average), scoring (each score, its time and the score after it) and the play by play (each drive, down and distance, *1-10*). | Game |

## Stage 27 — The 8 December hit list

| ID | Requirement | Check |
| --- | --- | --- |
| GB-5b | **A place kicker** (the kickoff, the field goal, the try): he stands off the ball, back and to the side (35 degrees off the kick's line), runs in on that line at his pace, plants beside it with the leg drawn back, drives the knee through and meets the ball with his foot: the ball goes only at contact, never before he gets there or after he has passed it; he follows through a step or three up the field. On a kickoff nobody on either side moves until it is kicked. | Lab |
| GK-10b | **Before the snap, moving by his numbers**: a shift, the motion and the safety's creep are pre-snap routes the engine runs, each man at his own speed, getting up to it and turning by his own numbers, round his team-mates and never through them (a man going across the formation runs behind the line, round the tackles, out to his spot). A shift is a jog to his new spot and set a full second before the snap; the motion is a jog still going at the snap, and the play starts him where his run has him, going as fast as he was; a man covering him in man goes with him. The picture draws each from the engine's path. | Auto · Lab |
| GM-9a | **The hole is made where the play goes**: the man over the hole (the point of attack) is doubled by the two linemen either side of him, a two on one that drives him off the ball (even when he holds them, two men's weight against his gives ground); the second comes off to the second level only once he has been moved, or the play has gone by; the rest each take the man across and turn him away from the hole. | Auto · Report |
| GM-9b | **The runner's read**: the hole the play goes to, open (nobody free in it, no block standing in it), he hits at full speed from the handoff, no read. Filled, he reads it: an aggressive man hits it anyway where the man in it is no bigger than he is; an elusive man takes any lane that has opened (another gap, the cutback, bouncing it outside), and with nothing there waits a beat behind his blocks (patience, by his reading) before he goes. He looks again every few tenths until he is past the line. | Auto · Report |
| GB-1a | **The camera leads a pass**: from the throw it goes most of the way to where the ball is coming down, so a catch on the sideline or deep is in the picture when it is made; it moves across the field quicker toward a sideline catch, and never tilts down so far that it looks straight down at the near sideline (it opens out instead). | Lab |
| GB-4e | **Replays cut round the key points**: every play keeps its key points (the throw, the catch or the pick, a block that sprang him, a cut to the open lane, a man made to miss, the sack, the strip, the score, the tackle). The full speed replay shows the whole play when it is short; a long one from a beat before its first key point to how it ended, never cutting the throw, the catch or the score. The slowed one is round the biggest moment and the ones next to it. | Auto |
| GB-7b | **The bug is an overlay on the whole broadcast**: the plays, the replays, the walk back and every cutaway (the stands, the sidelines, the replays the cutaways show) carry it; it goes only where another graphic takes its place and the score means nothing to it: a full card, the desk, the half-time show, the commercials. No down and distance on a kickoff, a try, or between a score and the kickoff. | Lab |
| GB-8b | **The booth calls the play as it happens**: a line at a time along the bottom while the play runs (the drop or the handoff, the throw and who for, the catch, the pick, the sack, the cut to the open lane, the man made to miss, the score); as it ends, what happened comes up and holds seven seconds. A call too long for two lines takes a third rather than lose its words (X-5a). | Auto · Lab |
| GB-21 | **After every drive, its story on the sideline**: the man who made it (the scorer, the drive's leading gainer on a field goal, the defender who made the stop) or broke it (the passer who threw the pick, the man who fumbled, the passer of a drive that went nowhere) on his sideline, up with his team-mates or sat with his head down, his name and his day so far under him and in the booth's words (*Hale has thrown 2 interceptions now. Not his day.*); then his moment of the drive again, slowed, with the drive in numbers (*That drive: 8 plays, 63 yards, 4:12*). A different angle each time; the crowd shots too, and a flag waved in the stand when they have something to cheer. The story of the game (GB-19) comes every minute or so of quiet. | Auto · Lab |
| GB-9a | **Grid Iron's own anthem**: each side in a line along its sideline, the camera going slowly along the home side's and then the visitors', the flag flying over the stand behind them. The other sports without their own fly the same flag over the crowd. | Lab |

## Stage 28 — The 8 December (morning) list

| ID | Requirement | Check |
| --- | --- | --- |
| GR-30 | **Standard depths**: under centre the passer is a yard and a bit behind the ball; in the gun 4.5 yards, the pistol 4. The tailback is 7 yards deep in the I, 6.5 in the others, beside the passer (4.5 deep) in the gun. In the I and jumbo sets a fullback stands 4.5 yards deep (4 in jumbo) in front of the tailback. | Auto · Lab |
| GR-31 | **A fullback**: the I and jumbo sets bring the bench back on as a fullback for that snap (the third receiver comes off), named and drawn as him by the broadcast. He leads through the hole (dive, iso, sweep, toss) or kicks out the end (power, off tackle), and carries on short yardage: third or fourth and inches (or a yard from the goal) is a jumbo set and a fullback dive, an iso, power or a dive. | Auto · Report |
| GM-9c | **The run calls do what they are for**: the dive (straight ahead, the fullback leading), the iso (the fullback on the linebacker), the trap (the guard pulls and kicks out the tackle let through), power (down blocks, the backside guard pulls up through the hole, the fullback kicks out the end), the counter (a step the wrong way, the guard kicks out and the tackle pulls up through), the sweep and the toss (pitched, the line reaching, a guard pulling to lead outside), the end around (the backside receiver takes it). The backside is hinged (its tackle, or its tight end when the tackle pulls, takes the end). The line plays its gap on a run, not the passer. | Auto · Report |
| MX-25 | **Tackles by direction**: a tackle met head on is the full tackle matchup; from the side or behind, his counters are only forward, aside or away (drive on, cut away, burst, shrug; drive on, spin out, pull away, lean), and when he goes down he falls forward. | Auto |
| MX-26 | **The trip**: a speed win from the side or behind trips him: his balance against gravity (harder the faster he is going). Lost, he goes down falling forward (the yards still gained); kept, he stumbles on slowed, and for a moment can only brace against the next tackle (tackleTripped). A low tackle can be hurdled (a speed play countered by agility); the landing is a trip too, and he keeps his speed by his agility. Both are called in the play by play. | Auto |
| MX-23a | **An escape parts them** (pass rush): nobody won it, so they come apart, the escaper carried on by his momentum along his line; each may engage again only after a beat (shorter by his agility), the instant rematch or the one avoided. Run blocks keep their stalemate: a parted run block hands the defender a free run at the ball (2 yards a carry fewer). | Auto |
| MX-27 | **A matchup is a progression**: each phase is its own table (the tackle's meeting, then the wrap up), set in the tuner by each table's *Then*; the tuner keeps a table open while you edit it. | Tuner |
| GR-2b | **The kickoff**: nobody but the kicker moves until the ball comes down or is caught in the landing zone. | Lab |
| GB-7c | **The bug, bottom right**: three rows and no dead space: the visitors over the home side (the ball by the side with it, the mark, the letters, the timeouts as pips, the score), the quarter and the clock in a column at the right, the down and distance with the play clock and the station's sun under them. The highlights show's mark moves to the top left. | Lab |
| GB-8c | **The feed**: beside the bug and as tall as it, the booth's words as they are said (the play by play, what happened, the story of the game, the fan cam's and the mascots' race's words), three lines at most; nothing drawn when nobody is talking. Where the bug is off (a card, the desk) it runs the width. | Lab |

## Stage 29 — The 8 December (noon) list

| ID | Requirement | Check |
| --- | --- | --- |
| GK-13 | **The playbook**: a play is its personnel (11, 12, 21, 10: content/gridplaybook.js PERSONNEL, the bench men it brings on), its formation, its scheme (the engine's gaps, blocking, routes and protection), the side it goes to and its flip (the counter that looks the same). Every team runs the whole book (each scheme from each personnel and formation it is run from). The draw is in it: a run off a pass look (the gun, the line setting to pass protect). | Auto |
| GK-14 | **The situation filters the book; the call is the shadow tree**: what is a good thing to do on this down, at this distance, on this part of the field, at this point of the game (fits: short yardage the downhill runs and the quick game; a long way to go the passes that go that far, the screen and the draw; backed up nothing that loses ground toward the end zone; the red zone no room for the verticals; chasing late, stop the clock; protecting, run it) leaves a list, from which the caller makes a short list of five. He calls the first and plays it against what the down says the defence will do (the 'call' matchup: the situation is the roller); countered, he does not like it and flips it to its counter or calls the next on the list, until the down does not counter it. The defence calls from its own book the same way. No lean to run or to pass anywhere: the old pass likelihoods and call weights are gone from the tuner. At the line he checks by the same tree (his personnel fixed). | Auto · Report |
| GK-15 | **A choice the field makes**: which way a play goes is the 'side' matchup (the wide side against the boundary, by how much wider it is); a pass's drop and its other routes, the passer's and the receivers' own matchups. | Auto |
| GK-16 | **The tempo is a decision**: no huddle when behind late (the two-minute drill: a stopped clock on a failed play is worth more than using it) or when the offence has not been moving the ball (first downs and points short of what its plays should make), the 'tempo' matchup by its aggression, decided at the start of each drive. No huddle keeps the eleven on the field (the call from their personnel); a huddle brings on the personnel the play wants. | Auto · Report |
| GR-14b | **The punt**: the punter 15 yards back (football's 13 to 15; the snap there in about 0.7 s, the ball off his foot about 2 s after the snap). Backed up, he goes only as deep as the end line lets him and the call is the speed punt with max protect (a quicker operation, the edge doubled, one gunner). The block is a rush: each edge rusher against his protection; one through gets to the block point by his get-off and speed, and only there before the ball does he get a hand on it. | Auto · Report |
| GR-20a | **Injuries by how the hit happened**: few hits hurt anyone ('hurt': lost on every phase); a low tackle at speed or a man in a block rolled up by a pile going down: the knee or the ankle (out for weeks; a knee at full speed can be the season); a big hit or two men running into each other: the head, a concussion check (off for a series, then a matchup says whether he has one: back in, or out the rest of the game and at least the next); a sack: the shoulder; the rest a hand, the ribs: a few snaps. A little give either way in how long. | Auto · Report |
| GM-13a | **The read is of the receiver and where the ball would meet him**: open when nobody can get a hand to that spot by the time the ball gets there (his reach and the ground he makes once he reacts); a man still on him in his route counts, a man in a block does not. | Auto |
| GM-13b | **On time**: a route is thrown to where it should be when the ball gets there. A receiver behind his route: the passer reading him sees it and throws to where he really is, a beat later; missed, the ball goes on time to the spot the route should have reached (and the adjustment or the cover decides it). | Auto · Report |
| GM-13c | **The rush on the throwing arm**: a rusher there as the arm starts forward goes for it: a chop or a swipe (agility, technique) before it comes through and the ball is loose; his weight through it (power) and it comes out a duck, short and hanging; speed, a hurried throw. | Auto · Report |
| GB-9b | **The anthem, produced**: thirty seconds in the home stadium: both teams in lines on their sidelines, helmets off, hands on hearts, the coaches in front of them, the singer at midfield; the league's flag on a pole over each end stand, drawn as a thing in the world (flag.js drawFlag3d) so every shot sees it from its own angle. The shots: wide from the home stand's corner; the singer, low, pushing in, with a lower third; along the home line; the flag from the field, looking up; along the visitors' line; three faces; wide from the other corner as it ends and the stadium comes up. | Lab |

## Stage 30 — The 8 December (afternoon) list

| ID | Requirement | Check |
| --- | --- | --- |
| GM-12c | **The back in protection** sets beside the passer at his depth, a big step to his side, facing up the field for a rusher; never stood in front of him turned to the ball. | Lab |
| GM-13d | **A fooled read** (the cover's disguise turning the passer's read round) passes up the man: he sees him covered and goes on. Only a zone baiting his last read gets a throw into it. | Auto · Report |
| GR-10a | **Holding is what a worn blocker's hands do**: never a move anyone makes, it happens when a blocker is beaten and his discipline has worn three tenths below his own (tired, frustrated). Called only if an official sees it: each looks at the ball, watches one thing at a time (a second on each), and cannot see through bodies, so what is called is mostly in the open near the ball. A man flagged plays it safer the rest of the game (his discipline up, his edge a little down). Late hits and interference are their own matchups. | Auto · Report |
| GB-4f | **Most plays are shown again** while the sides walk back: the last play's own moment (the stop, the man who beat his block to make it, the pass knocked away, the cut, the block that sprang it), from the field's level or the end zone; a play with a flag on it is not shown again, its time going to a recent big play or the story of the game. | Auto · Lab |
| GB-4g | **A big play's second moment** from another camera (the block that sprang it, the man made to miss, the hit that ended it), after its replays. | Auto · Lab |
| GB-22 | **The sidelines are the roster**: every man not on the field is on his sideline: a front row stood along the team area, a second row, some sat on the bench; the unit going on next stood at the white with its helmets on; the kicker warming up when a kick may be next; the last man hurt on the bench with a trainer; a passer who threw a pick (or a man who missed the tackle on a score) sat with his coordinator over the tablet; the head coach and both coordinators at the front; fourteen depth men filling it out. | Lab |
| GB-20a | **The units change off camera**: the punt, field-goal and kicking teams come on while the broadcast is on the sideline or the stand; the picture comes back with them on their marks (no segment of men jogging on and off). | Lab |
| GM-38 | **Out of bounds in a play**: a man carried out by his block or his route comes straight back in (square to the line, a step inside it) before he does anything else, out of every matchup while he is out. | Auto |
| GT-6a | **The marks are the animals**: each mascot a clean silhouette (the bear's face, the elk's antlers, the wolf, the crocodile's jaws, the vulture, the elephant, the scorpion, the heron, the hippo, the otter, the raven, the camel) on a 32-pixel grid, in a ring, in the mascot's colour; bare (no ring) in the bug. Letters are for marks that are not an animal or a team's choice. The Logo maker picks the animal and puts any team back to its own mark. | Lab |

## Stage 31 — The 8 December (evening) list

| ID | Requirement | Check |
| --- | --- | --- |
| GB-7d | **Down and distance always on the bug** while the game is on (KICKOFF for a kickoff, PAT or 2-PT TRY after a score, never before the play that scores); the play clock in its own box beside it whenever it is running; a flag takes the play clock's box (that time is not being used). | Auto (A-8), Lab |
| GR-10b | **Both clocks stop for a flag**: the play is whistled dead and neither clock runs while the officials sort it out. After enforcement the game clock starts again on the ready if the play would have kept it running (in bounds, not incomplete), and on the snap late in a half (the last two minutes of the first, the last five of the second); the play clock runs from 25, not 40. | Auto |
| GB-23 | **The flag, seen**: it leaves the hand of the official who saw the foul at the moment he saw it (the sim records who and when) and flops bright through the air to the grass a few yards on toward the foul, and lies there; FLAG on the bug. After the play: the flag on the grass; the official who threw it walks to the white cap and they confer; the white cap, close up, points to the side that fouled and gives the foul's signal (holding, interference, a personal foul, a face mask, offside, a false start) as the call is made; then the spot and the down move. | Auto, Lab |
| GT-6b | **The marks are vector art**: layers of shapes, mascots and words, each placed, sized, turned, filled (the mark's primary, second and accent colours, white or black) and outlined. Nothing is pixels in the design: the picture draws it at its own size (six pixels in the bug, eleven, a card's 24, the wall), and the coarsening is the picture's. The words are drawn from the outlines of the display faces in assets/fonts (tools/logo-fonts.py). | Auto |
| GT-6c | **The mascots side on, whole**: each animal a full side-profile silhouette (game-icons.net and Font Awesome Free under CC BY, the wolf and the crocodile drawn for the game; credits in assets/README.md), each club's default mark its own concept in its own colours (a roundel, a shield, a crest, a diamond, a hexagon, a sunburst). | Auto |
| GT-6e | **The Logo maker is an icon tool**: layers (raise, lower, copy, remove), add a shape, a mascot or words; drag the picked layer on the big view, the wheel sizes it; every setting by hand; starts from any of the design houses (GT-6g); back to the team's own. The mark sharp beside it, as the TV draws it at four sizes, on a jacket and a wallet. Nothing is cut off unless moved or sized past the mark's square. | Auto, Lab |
| GT-4c | **The shirt's print**: every player's kind's three letters across the shoulders of his back as a nameplate (YAK, OLM, EEL) with his number big under them in the middle of the back, the number on the front of the chest and the club's mark (its mascot, bare) under it at his left; each centred on the body (checked square on, either way, on the old figure and the rig); in the tone that stands off the shirt, on the shirt's own surface so it turns and bends with him; the TV's own letters, so it reads in close-ups and goes to a few pixels far off. | Auto, Lab |
| GT-4d | **The Kit maker** (Build, `js/ui/kitmaker.js`; KITS in `js/content/kits.js`): every club's kit in the four leagues, changed in Build mode and worn on the next game on any TV. The shirt (light or dark); its pattern in the side's accent (plain, stripes, pinstripes, hoops, halves, sash, chevron, yoke, side panels, chest band), how big its repeat and how broad its bands; the print: across the back his kind, the club's name or nothing, how far down, how tall, how arched; the number on the back (or none), how far down and how tall; the number on the front in the middle, at his left or his right, or none; the club's mark on the chest at his left, his right, in the middle or none, how far down and how big; the letters in the club's own face, the TV's letters or any display face, with a line round them in the accent if asked. Beside it a player in the kit, front, back and turned, at the TV's three sizes (a close-up, the play's camera, far off) and the close-up zoomed in. The print is on every league's players now (`js/ui/kitprint.js`), not Grid Iron's only. | Auto (`tests/kits.mjs`) |
| GM-39 | **Going down with it, reached or kept** (the coaches' rule, from an AP piece with NFL coaches on stretching for the goal line: reach only when it decides something): a man with the line to gain or the goal line within his arm's length on the way down reaches the ball out for it by his aggression (the less elusive the readier) against how much it decides (the goal line and fourth down most, third down some, else never); the men on him go for it, their tackling against his carrying (the ball kept, as at the passer's arm): won, it comes loose where he reached it, else the ground is his. Anyone else tucks it and goes down on it. About two reaches in three games. | Auto · Report |
| GT-4e | **The ball in the hands and the letters in the club's face**: whoever has the ball holds it as part of his body (a football, leather with a lace): the passer at his chest in both hands in the pocket and in the throwing hand through the throw, a runner tucked high and tight along the forearm, a catcher in both hands, down with it tucked under him or reached out in his hand. The kind's letters big across the shoulders and the number under them in his club's own face (its design house's), cut from the face's outlines, so the picture's pixels coarsen them and nothing else. | Lab |
| GT-4d | **The helmet fits the head**: every head is its own animal's at one volume (AN-11), and the leather helmet is one real size over all of them, set on each head's own crown (its top just over the head's, its middle over the head's top part): an emu's or an asp's long neck no longer blows the helmet up with it. | Lab |
| GT-6f | **The mascots in action, side on and face on**: every club's animal is one known for the game (power, speed, the hunt) and its own (overlap of kind is fine, as the pro leagues have their birds and cats: here bear, stag, wolf, crocodile, condor, panther, scorpion, hawk, ram, shark, raven, stallion, jackrabbit, rhino, bison, gorilla, boar, cougar, cobra, hornet, bull, falcon, mallard, marlin). Each drawn three ways: in action at full stretch (the charge, the pounce, the gallop, the leap, the rear, the stoop, the breach, the strike, the dive), its head side on, its head face on. From icon sets where one draws it (game-icons.net, coolicons, EmojiOne, Fluent Emoji); otherwise built (tools/mascotbuild.mjs: a skeleton posed for the move, each bone a tapered limb, the species' own head, horns, mane, beak, fins; written into content/logoart.js by tools/mascot-art.mjs). The animals that left the league (elk, vulture, elephant, heron, hippo, otter, camel, horse, kangaroo, frog, locust, goose, swan, turtle) stay in the Logo maker for new clubs. Renamed clubs start their league records afresh (records are kept by name). | Auto, Lab |
| GT-6g | **Design houses**: every club's mark (Grid Iron's and Kickball's) is drawn by one of nine studios with a hand of its own — Varsity Works (the collegiate shield, the animal in action keylined, block capitals), Proline (no badge, the animal big and leaning, a heavy keyline, a swoosh), Heritage & Co. (the roundel and ring, the head side on, the town and name round it in Roman capitals), Splash Studio (the burst, the face on, the code in comic letters), Banner & Script (the animal over a ribbon, the name in script), Deco House (the octagon and band, the face on, deco letters), Frontier Signs (the plank and star, the head side on, western type), Old Guild (the crest, the town's initial in blackletter behind the head), Blockhaus (the hexagon, the code in inline block letters). Each house draws several clubs; no two clubs next to each other in a league are by the same house. The words are fitted to their room. | Auto, Lab |
| GT-6h | **More houses, and a mascot drawn in order** [8 Dec, Kickball]: twelve more design houses that work a club's letter, place, name or code into the mark (`js/content/markconcepts.js`, KICKBALL.md KC-1), each taking options (its face, the view of the animal, its badge), offered in the Logo maker beside the nine; a mascot drawing's parts paint in their order, a part may be the animal's colour again over its light detail (a nose on a muzzle) and a cut takes out only what is under it; words may be fitted to a width (`fit`). Rye's capital height read from its H (its table says 177). | Auto |
| GT-6i | **The small versions, by hand**: nothing of a mark is ever left out small on its own. Its owner can turn any layer off at any of the TV's four sizes (6, 11, 24, 48 pixels: "Turned off at"), and ticks each size as looking right once checked ("Looks right at"); the maker points out what might be turned off (words under three pixels tall, a badge filling the bug) for the owner to decide, one button each. | Auto |
| GT-6j | **A letter with the animal in it** (the Bengals' striped B, the Rams' horn): a layer of its own, the club's letter in one of the faces with parts of an animal built into it (`js/content/marksym.js`: cut through it, grown out of it, or picked out on it in the light colour), any club's in the Logo maker (+ Letter with its animal); the Emblem house draws one for any club. **The club's place and name** are set in the Logo maker for either league (CLUB_NAMES), used everywhere at once, its records carried to the new name. | Auto |
| GT-6k | **Letters drawn, not set** (`js/content/letterforms.js`): every capital as the line a pen follows, drawn in a studio's hand (weight, thick and thin, how a stroke ends, how far it leans); any stroke can be the animal's own part instead of ink (a tail, a body with its fin and flukes, a claw, a tusk, a trunk, a horn, an arm, a neck and head, quills, a feather, a bill, a ghost's wisp, a cue …), or carry a part cut into it or on it (stripes, bands, pips, a fin, a suit, a rake, a coin's edge); ornaments for the whole letter (a crown, a top hat, a jester's cap, a mask, eyes, ears, antlers, horns, a comb, eye patches, a clover); two letters drawn one through the other. | Auto |
| GT-6l | **The design studios** (`js/content/studios.js`): ten studios (Varsity Works, Proline, Heritage & Co., Splash Studio, Banner & Script, Deco House, Frontier Signs, Old Guild, Blockhaus, Tubeworks), each with its principles written down and its own hand, grounds, colours and way with the animal. Each makes, for every club of the four leagues, a symbol and letters: the club's own, its two letters together, and the letters its animal or thing makes best, each with a town to go with it (a suggestion; the club is renamed only by its owner). `tools/studios.mjs` holds each up to its studio's principles and the trade's (still the letter, the animal is the letter, not clogged, holds up small, colours apart, not another studio's) and the owner's critiques, writes its score and notes, and picks each studio's best letter for each club (`js/content/marklib.js`). Nothing is thrown away. **Any mark to any club** (MARK_OF): the Logo maker shows the studios' marks for the club, or for any other club of any league, and one click gives it to the club; the pencil copies it in to edit. Globall's and DribbleHoops' clubs (the House's own themes: dice, chips, cards, a crown, a seven …) have their symbols and marks too, each by a key of its own; **every club's three letters** can be changed (shown everywhere, its key unchanged). | Auto (`tests/marks.mjs`) |
| GT-6m | **Each studio draws its own** (9 December; `js/content/drawn.js`): no studio shares another's drawing, and nothing goes behind a mark. Every studio draws the club's animal or thing itself, head on, side on or in action, in up to four tones of the club's colours (its body, the dark that shapes it, the light, the line), its own way: **Varsity Works** head on, bold, a line round every part; **Splash Studio** head on, puffed round, big eyes, a grin; **Deco House** head on, even, cut corners and an inline; **Blockhaus** head on, every edge on the eighths of a turn, parts set apart; **Tubeworks** bent as tubes; **Proline** side on, cut to facets, roaring; **Old Guild** side on facing left, the neck torn off in points (heraldry's *erased*); **Frontier Signs** side on, carved like a woodcut; **Banner & Script** side on, swept back for speed; **Heritage & Co.** the drawings the game already had, drawn up smoother with a line. Each studio also sets **the club's name and its town** in its own type (arched varsity block, leaning sans, Roman capitals, comic with a shadow, script with a tail, deco, western, blackletter, extruded block, neon) and **its two letters** (the town's and the name's, the animal in them). **The critique**: each studio draws every club's symbol twelve ways (other eyes, mouths, colourways, a wider head), judges them (it stands off pale and dark grounds; its tones stand apart and still show at 24 pixels; few specks small; it fills its square; a face on is even; it is not like another studio's), tries the best four again with a line round them and in the next colourway, and keeps the best (`marklib.js` SYMBOLS, with its notes). Drawn so far: the lion, the mammoth, the flamingo, the crab, the panda and the ghost; every other subject is each studio's hand on the game's own drawing until it is drawn. | Auto (`tests/marks.mjs`) · Build |
| GK-17 | **Build → Playbook**: plays drawn up by hand, offence and defence, on the field as they line up; every man's assignment by clicking him. The book's starting designs are football's own (Power O, Counter GT, Inside Zone, Smash, Mesh, Four Verticals; Cover 2, Cover 3, Cover 1 Robber, Fire Zone). Saved plays go into the book every team runs (the situation's filter decides when). | Auto, Game |
| GK-17a | **The offence's assignments**: a lineman blocks the man across, doubles the point of attack, down blocks, reaches, pulls to lead, kick out or trap, climbs to a backer, or pass protects; a back or an end carries through the gap (A … edge) by the run's type (dive, iso, inside and outside zone, power, counter, trap, sweep, toss, draw), fakes, leads, kicks out, stalk blocks, runs a route from the tree (flat, slant, quick out, hitch, stick, curl, comeback, out, dig, drag, cross, corner, post, go, fade, seam, wheel, swing, angle, arrow), or checks for the blitz then releases. A pass's drop sets its read timing; its first and second reads, play action and the screen are set by hand. | Auto |
| GK-17b | **The defence's assignments**: a rush through a gap on a side, man on a receiver, a zone (flat, curl, hook, middle hook, robber, deep thirds, deep middle, deep halves, quarters), or a spy on the passer. The play is called as its family (box, zone, man, blitz, prevent) and is one of that family's calls for every team. | Auto |
| GK-17c | **The options**: before the snap, what the play flips to when the down says it is covered and what it checks to against each front the passer reads; after it, the hot route against pressure (five or more rushing) and a receiver's sight adjust (his route by the coverage he reads over him: read wrong, he runs the other). | Auto |
| GK-17d | **The engine starts each man on his assignment**; after the snap it is the matchups. A route is run as the man can run it and read as the passer can read it; the ball goes only to a receiver of his on his route. Try it: the play against every defence, sixty snaps each, by the game's own engine. | Auto |
| GB-20b | **The personnel change in the picture**: between plays, where the man in a place for the next snap is not the one who played the last (a fullback, a second end, a fourth receiver), the new man jogs on from his sideline to the huddle and the man he replaces jogs off, each at his own pace, whether or not the picture is on them. | Lab |
| GM-31d | **The developer's rings** (the remote's ◎, developer mode): once for the man with the ball — his body (black, by power), his reach (white, out with his speed), his look (the light span ahead, by his reading technique, narrowing with speed), the line to the point he is steering at with a dot along it for how far through reading the play he is (white once read), and two spokes for how far round he can turn in half a second at his pace (by agility) — with the bodies and reaches of every man within seven yards of him; again for every man whole; again for off. Drawn on the grass from the engine's own numbers, recorded every tenth with the tracks, so the matchup system can be tuned by eye. | Lab |
| GT-7 | **Twenty-four teams** [8 December, late]: twelve more from the land round the House (Burrow Hills Jackrabbits, Veld Rhinos, Pasture Bison, Morning Peaks Gorillas, Frigid Pines Boars, Terrace Cougars, Wellspring Cobras, Blossom Field Hornets, Bramble Bulls, Paddy Falcons, Reed Canal Mallards, Coral Bath Marlins; the first twelve now Bears, Stags, Wolves, Crocodiles, Condors, Panthers, Scorpions, Hawks, Rams, Sharks, Ravens, Stallions — GT-6f), each with its stadium, kit, squad, bench, coaches, way of playing, record and its own mark. Twelve games a week (one on the second day, nine on the fourth, two on the last). A mascot that is no racing beast races the fan alone at half time. | Auto |
| GF-2a | **The marks on the field at full size**: the home side's mark painted at centre field 13 yards across and on every third wall board, drawn from its vector art finer than any camera sees it, so the camera's own pixels (and the set's picture) are all that coarsen it. | Lab |

## Stage 32 — The playbook, as a staff uses one (8 December, night)

The owner's direction: more plays that use the system, each designed off a concept that beats something on the other
side, with variations; personnel and formations as the book's spine, the same concept run from many of them; every play
labelled with what it is for; and a staff that, given the situation and what it expects the other side to call, filters
the book down to about four plays the call is rolled from, one of the others the audible the passer can check to. About
300 plays a side, most of them coming from the variations (personnel, formation, strength, motion), so the runs in
particular are seen many ways.

| ID | Requirement | Check |
| --- | --- | --- |
| GK-20 | **Personnel groups** (offence, backs then ends): 10, 11, 12, 13, 20, 21, 22. Who comes on is the squad's men and the bench's (GT-5): a fourth receiver (the bench receiver), a second back or a fullback (the bench back), a second end (the bench lineman), a third end (the bench defensive lineman as a jumbo end). The defence's: base (4 down, 3 backers, 4 backs), nickel (the bench back in for a backer), heavy (the bench lineman in for a safety: the goal line and short yardage). | Auto |
| GK-21 | **Formations by personnel**, each where every eligible man lines up (on the line or off it, inside, wide, in the backfield; the strong side and the weak): for 11 ace, gun doubles, gun trips, bunch, pistol, empty; for 10 spread, trips, empty, pistol; for 12 ace twin ends, ace wing, gun with the end flexed, pistol; for 13 heavy, heavy wing, pistol; for 20 gun split backs, pistol pony, gun trips; for 21 the I, offset I strong and weak, split backs, pistol with the fullback; for 22 I tight, offset I, wing, jumbo. The engine lines them up as written; a shift or motion moves one man from his spot. | Auto |
| GK-22 | **Concepts, each a counter-punch**: a play is a concept (football's own: inside and outside zone, duo, power, counter, trap, iso, dive, toss, sweep, the jet sweep, the draw, the fullback dive; the quick game's slant-flat, stick, snag, spacing, all-hitch; the drop-back game's smash, flood, mesh, shallow cross, dagger, levels, curl-flat, Y-cross, four verticals, post-wheel; play action's boot, the shot and the deep cross; the screens to the back, the receiver and the end) run from a personnel and formation. Each says **what it beats** (the fronts, the coverage shells and families it is drawn against), **what beats it** and **what it is for** (short yardage, the goal line, a long way to go, the two-minute drill, a pressure beater, a shot), and the play that answers what beats it (its flip). | Auto |
| GK-23 | **Routes by where a man lines up**: a concept's routes are written for the receivers' places as football numbers them (outside in on each side: #1, #2, #3; the backs), so the same concept read from doubles, trips, bunch or empty gives each man the route his spot has. A run's blocking is written for the line and for each back and end by his role (lead, kick out, seal the edge, stalk the corner, the fake). | Auto |
| GK-24 | **Variations**: each concept from every personnel and formation that can run it, to the strength and away from it (the runs), with built-in motion where the concept wants it (the jet, the orbit, the short motion to tighten a split) and without; a pass from under centre or the pistol as play action where it has a run to fake. About 300 plays on each side. | Auto |
| GK-25 | **The defence's book the same way**: fronts (4-3 over and under, wide nine, bear, 3-4 odd, nickel 4-2-5, goal line) by personnel, coverages (cover 0, 1, 1 robber, 2, 2 man, tampa 2, 3, 3 buzz, 4, 6, prevent), pressures (none, the middle backer's A gap, the edge backers, the nickel, the corner, the safety, double A, the fire zone with an end dropping): each call labelled with what it is for and what it beats, called as its family (box, zone, man, blitz, prevent) so the call matchup still counters by family. About 300. | Auto |
| GK-26 | **The staff's sheet**: before each snap the staff filters its book: the situation (GK-14: down, distance, field, the clock, the score); the personnel they can field with the time they have (GK-27); what they expect the other side to call (the call matchup, the down the roller: the family and the shell they think is coming); the players' abilities (the carrier's carrying, the passer's passing and his reads' running and catching, the line's blocking, against the defence's). What is left, best first, comes down to **about four plays**, each a different concept, the call **rolled** from them (the call matchup, GK-14). The defence's staff does the same with its book: what it expects from the personnel and formation it sees and the situation. | Auto, Report |
| GK-27 | **Changing personnel takes time**: a group that is not the one on the field costs the huddle (the play clock runs longer, the time at the line shorter), and the defence gets to match it (its personnel by the offence's: nickel against 10, 11 and 20; base against 12 and 21; heavy against 13 and 22 at the goal line or a yard to go, else base). With no time (no huddle, the hurry-up, the two-minute drill), the offence calls from the men on the field and the defence keeps its own. | Auto |
| GK-28 | **The audible is on the sheet**: the passer's check at the line (GK-10) is to one of the sheet's other plays, the one drawn against what he reads, in the same personnel; the defence's check is to another call on its sheet. **The motions and shifts are the play's own** (built in), and are skipped when the play clock or the game clock leaves no time for them. | Auto |
| GK-26b | **Practice grades**: every run in the book is run against the base defences in the game's own engine (`node tools/book-practice.mjs`, written to content/gridpractice.js); the staff weighs a play by its grade and a run that averages under 1.5 yards in practice is cut (a concept from a formation the engine cannot block: 38 of 426, mostly the toss and the counter from the spread looks). | Auto |
| GK-29 | **The book can be read**: Build → Playbook lists every play by personnel and formation with what it is for and what it beats; the report prints how often each concept, personnel and formation is called and its yards a play. | Lab, Report |

**As built (8 December, night)**: 942 offensive plays (32 concepts, 33 formations, 7 personnel groups; 904 on the sheets after practice) and 268 defensive calls (8 fronts, 11 coverages, 11 pressures; base, nickel, heavy). In 80 games every personnel group and 30+ formations are called, about 30 concepts; nickel against the spread groups, base against the big ones; the passer's audible always from the formation he is in. Runs 3.4 yards a carry, passes about 6.5 a play (man coverage is now played as drawn, so it is no longer the easy read it was); run share 32% on first and ten or less, 73% passes on third and three or more. Build → Playbook searches the book (a concept, a personnel group, a formation, a front, a cover, what it is for) and copies any play into your own plays to change; the report's concept table is still to come.

## Stage 33 — Rosters, packages, team books and the off-season (8 December, late)

The owner's direction: defences as varied in personnel as offences; the personnel groups not seven but every way the
skill places can be filled, vetted against real football; every play tagged for the situations it is for, so a staff
looks a play up rather than searching for it; a full special teams book; each team using its own book of no more than
300 plays, chosen by its staff from its own players by simulating against each other; and a league that goes on year
to year: contracts, age, retirement, the draft, free agency, training camp, preseason and practice through the season,
the practice squad scouting the next opponent from tape.

### Rosters

| ID | Requirement | Check |
| --- | --- | --- |
| GT-8 | **A full roster**: 53 men a team, as football's are: 3 quarterbacks, 3 tailbacks and a fullback, 6 receivers, 3 ends, 9 linemen, 4 ends and 4 tackles on defence (one a nose tackle), 4 outside and 3 inside backers, 5 corners, 4 safeties, a kicker, a punter and a long snapper; and a **practice squad** of 16 (two at most of a position group) who do not play on Sundays. Each man has his position's build (the fullback, the nose and the snapper their own), his age and his contract. The 24 who start are the squad as before; the rest are the depth chart, best first by position. | Auto |
| GT-9 | **The depth chart decides who is on**: the men a snap needs (the personnel, GK-30, GK-31) are the first healthy ones at each position not already on; a man hurt is replaced by the next at his position. | Auto |

### Personnel

| ID | Requirement | Check |
| --- | --- | --- |
| GK-30 | **Offensive personnel is the formation's**: a formation says what each of the five skill places is (a tailback, a fullback, an end, a receiver), so the personnel is what it lines up: backs 0 to 3, ends 0 to 3, receivers 0 to 5, five in all, as football uses them: 00, 01, 02, 10, 11, 12, 13, 20, 21, 22, 23, 30 (the full house and the diamond), 31; and a sixth lineman as an end (jumbo) on the goal line. | Auto |
| GK-31 | **Defensive packages**, by how many linemen, backers and backs: base 4-3 and 3-4, 5-2, 4-4, nickel (4-2-5, 3-3-5, 2-4-5), dime (4-1-6, 3-2-6), quarter (3-1-7), and the goal line (6-2-3, 5-3-3); each place filled from the depth chart by the package's positions (a nickel or dime back, a nose, an edge backer stood up). Each package has its fronts (over, under, wide nine, bear, okie, tite, the stack, the eagle) and the coverages and pressures written for its places: how many rush and how many cover, and how (a stunt, a sim pressure, a zone blitz, a spy, a bracket). | Auto |
| GK-32 | **The packages answer the personnel** (GK-27): against 00, 01 and 10 dime or nickel; against 11, 02 and 20 nickel; against 12 and 21 base; against 13, 22, 23 and the three-back sets base or 5-2, the goal line in short yardage; the quarter on the last play. | Auto |

### Tagged, and each team's own

| ID | Requirement | Check |
| --- | --- | --- |
| GK-33 | **Every play is tagged for its situations**: the downs, the distances (inches, short, medium, long, very long), the field (backed up, own, midfield, plus territory, the red zone, the goal line) and the clock (normal, the two-minute drill, the four-minute drill, the last play) it is for, worked out once from GK-14's filter; the staff's sheet looks the situation up in that index and never searches the book. | Auto |
| GK-34 | **Each team's book**: no more than 300 plays a side, kept as a tag on the play (the team's code), covering every situation (at least a few plays in each that comes up), chosen by the team's staff for its own players (GK-38). The staff calls only from its own book. | Auto |
| GK-35 | **The special teams book**, every kind football uses: the kickoff (deep middle, deep to a side, the sky kick, the squib, the onside expected and the surprise onside, the hands team against it); the kickoff return (middle, to the left or the right, the reverse); the punt (spread, the shield, the rugby punt, the directional and coffin-corner kick, the pooch from plus territory, the fake: a pass and a run); the punt return (a return middle or to a wall, the safe call with the fair catch, the all-out block); the field goal and the try (the kick, the fake run and pass, the swinging gate for two); the field goal block (up the middle, off the edge). Fewer formations and personnel than the offence's, but nothing football commonly does left out. | Auto |

### The year

| ID | Requirement | Check |
| --- | --- | --- |
| GL-1 | **Contracts**: every man signed for 1 to 5 seasons; when it runs out he re-signs with his team (if it wants him and has the room on its roster) or goes to **free agency**, where the teams with a gap at his position sign the best they can. | Auto |
| GL-2 | **Age**: each season every man is a year older. Speed, strength and stamina grow to the middle twenties and fall away after about thirty (a big man's later, a back's sooner), and an older man tires sooner; technique and discipline keep growing, and his mood steadies. A man **retires** when he is old for his position, or slowed past use, or after too many seasons. | Auto |
| GL-3 | **The draft**: every off-season each team takes young men (21 or 22) in rounds, the worst record first, each team for its biggest gaps; then the rosters are filled to 53 and the practice squads to 16 from free agency. | Auto |
| GL-4 | **Training camp, the preseason and practice**: a team's staff picks its book (GK-34) by simulating its own players against each other in the game's own engine: **training camp** many games' worth of snaps, its offence against its own defence; **the preseason**, three games against other teams, worth only a small targeted change to the book; **through the season**, a few games' worth of snaps each day between games, with the **practice squad** running the next opponent's plays from its tape (the plays it has called this season) against the team's own, refining the week's game plan (which of its plays it likes against them). | Auto · Report |
| GL-5 | **Deterministic**: the same seasons and the same saved tables make the same rosters and books (each off-season from the league's seeds and the browser's own last season, GL-6); the work is done in the TV's spare time and kept, never a pause. | Auto |

**As built (9 December, early)**:
- **Rosters** (GT-8, GT-9): 53 a team and 16 on the practice squad, ages, seasons and contracts; the bench's first six are
  the backups they always were, so nothing that counted them moved; a man hurt is replaced by the next at his position.
- **Personnel** (GK-30): 13 groups from 43 formations (00, 01, 02, 10, 11, 12, 13, 20, 21, 22, 23, 30, 31, and the jumbo
  with a sixth lineman), each slot filled from the depth chart for the snap. **Packages** (GK-31): 12 (4-3, 3-4, 5-2,
  4-4, nickel 4-2-5, 3-3-5, 2-4-5, dime 4-1-6, 3-2-6, quarter 3-1-7, goal line 6-2-3 and 5-3-3) with 18 fronts, each
  front's own rush and two-gap men; 11 coverages and 13 pressures (adding the dime blitz, the sim pressure and the spy).
  The league's book: about 1,190 plays and 495 defensive calls.
- **Tags and team books** (GK-33, GK-34): 480 situations (down, distance, field, clock); every play's own list of them
  and its words (*3rd short red-zone*) worked out once; each team's book 300 and 300, every situation the book has a
  play for covered by at least three of its own, no concept over 16 nor front over 40, every package with a few calls.
- **Special teams** (GK-35): 32 calls in 6 units; an everyday call picked, the situation's own where it says (the
  onside behind late and the hands team against it, the shield backed up), an answer to what the other staff is
  expected to do, and a gamble (a fake, the surprise onside, the all-out block) only when the staff wins two reads of
  the other's. A fake is a snap from the up-back's set.
- **The year** (GL-1 … GL-3, GL-5, sport/gridyear.js): each off-season from the league's seed; the season's rosters
  from the first day of the off-season before it (its signings, draft and camp are the next season's).
- **Practice** (GL-4, sport/gridpractice.js): camp 20 games' worth of reps a team, the preseason 3 and at most 8 plays
  swapped, the week's practice 3 games' worth a day against the next opponent's tape making its plan; all in the TV's
  spare time, season 0's camp and preseason run once for every browser (tools/book-camp.mjs, content/gridcamp.js).

**Interpretations to confirm (Stage 33)**: the draft goes weakest roster first where the browser has no table for last
season (GL-6 now takes the record from the save); a team's book is 300 offensive
plays and 300 defensive calls, the special teams book on top of it for every team; practice scores a rep by whether it
made what the down needed and its yards; the practice squad's tape is the plays the opponent called (GL-9).


## Stage 34 — The save, every game kept, nobody pops up (9 December)

The request: the browser takes last season's rosters, players and records from its save; every game's called plays
are logged (the play, its formation and personnel, the defence's package, the special teams' calls, and the situation
each was used in) for the tests and the practice squad's tape; any game can be replayed and each has a highlight reel
(the dull plays need not be kept); interference more likely from fatigue, frustration or a lack of technique; and
nobody pops up at the end of a play: he gets up, often helped up by a team-mate.

| ID | Requirement | Check |
| --- | --- | --- |
| GL-6 | **Last season from the save**: each season's rosters (the men, numbers and ratings, exactly) and table (won, lost, points for and against) are kept in the browser; the next off-season starts from this browser's own last season, its draft in the order of the worst record first. | Auto |
| GL-7 | **Every game can be played again, with its reel**: each game is kept with its seed, sides, season and the staff it was played with (both books and plans), so it replays exactly; each has a highlight reel of its best plays (at least three, at most eight), the rest are not kept. | Auto |
| GL-8 | **The calls logged**: for each snap and kick, the quarter, clock, down, distance, spot and score; the offence's play (concept, formation, personnel), the defence's call and package, the special teams' calls, and the result. | Auto |
| GL-9 | **The tape is the calls, and only the calls**: no team ever sees another's book. The practice squad runs what the next opponent actually called on film (its last three games kept), the plays called most the most. Little or no film is little ability to scheme against them: the week is built off **self-scouting first** (the team's own calls on film, else its own book, run at it by the scout team), the opponent's film woven in by how much of it there is (about two games' worth, 150 snaps, for the film alone). A preseason game is played against the other team's own calls (its staff's choice); the team learns only how its own plays went. | Auto |
| GR-10c | **Interference from a worn or unskilled man**: a defender's hands come on when his discipline as he plays (worn by fatigue and frustration) is below a bar that is higher the poorer his technique at covering. | Auto |
| GA-7 | **Nobody pops up**: a man on the grass gets up through the kneel; often a team-mate near him comes over and helps him up (docs/ANIMATION.md). | Auto |

**As built (9 December)**:
- **The save** (sport/gridsave.js, one localStorage entry; in memory for the tests and tools): rosters for the last two
  seasons (about 120 KB a season, every play id once in a dictionary, numbers in base 36, lossless), every season's
  table, every game's pin, reel and result (a few hundred bytes), and the calls of the latest 150 games (about 4 KB a
  game). Full: the oldest calls go first, then the oldest games. A season's rosters are read back from it; an older
  season is made again from season 0 and the tables kept, the same as it was.
- **Which games**: every game the league plays (counted at once) and the Book's games (counted when settled).
- **Replays** (gridiron.js replayGame, reelGame, keptSim): the kept game's season and staff pinned, its seed and
  strengths; the highlights library, the stats and a bet's game all play a kept game through keptSim, so the reel
  stays the game that was played after the books and plans change. A man's forty is worked out as he is seated (his
  number is part of it), so a kept roster is the roster.
- **Interference**: the bar is 0.64 + 0.16 × (1 − his technique at covering), about the old 0.72 for the average man.

**Interpretations to confirm (Stage 34)**: self-scouting means the scout team runs the team's own tendencies (its film, else its book) at it, so the week's plan is what holds up against what it does itself, until the opponent's film takes over at two games' worth; the save holds the calls of the latest 150 games (a season is 168), the
rosters of the last two seasons and the reels and pins of every game; a Book game played but never settled is kept but
does not count in the table; the reel is picked by the same kinds of play as the highlights (touchdown, takeaway,
block, fake, onside, sack, long field goal, stop on downs, a gain of 20 or more), best first; the TV's tunables are not
part of a pin, so a game replays exactly only while they are left as they were.

## Stage 35 — The measure of a man, plays that learn, punts aimed, the broadcast's accuracy (9 December, afternoon)

The request: the down and distance lines visible in play; play calls in the booth that were not accurate; plays that
keep losing ground recognised and kept to the situations they work in, and their timing or routes adjusted over time
until every route works; punts aimed by the play (the sidelines, inside the ten) and boomed only when the play needs
it, the punter's own numbers deciding how close he gets; gang tackles joined and drawn properly, and nobody sliding in
a held pose around a pile; a facing bug on the field goal's protection; players heading back the moment a play ends,
the personnel changing as the next play is picked; a team named in the booth by its city or its mascot, never both and
never its letters; and the players' movement calibrated to the combine: the 40 between 4.2 and 6.0 seconds, the
three-cone at best 6.28, speed as top speed, power as changing speed (accelerating, and anchoring against a change
forced on him), agility as holding speed through a change of direction and the turn itself, technique making the most
of them; height faster but getting less from power, weight more power but less agility, agility at its best in the
shortest and lightest frame, technique taking back what the frame costs; nobody past what the best can do.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-40 | **The measure of a man** (sport/gridbody.js): every man has a height and a weight (by position, from the league's measured rosters, the stronger the heavier) and moves by his four numbers and his frame. Top speed is speed's; acceleration (getting up to speed) is power's; the most his speed can be turned or stopped (the cut and the plant) is agility's; the anchor (how much of his speed a bump takes off him) is his power against the other man's. Height adds to speed and takes from power's effect; weight adds to power and takes from agility; technique takes back part of what the frame costs. Every effect is held inside the range of each capability, so nobody passes the best. Calibrated by running the combine's own drills in the engine's motion: the 40-yard dash 4.2 s at the very best and 6.0 s at the slowest; the three-cone (L) drill 6.28 s at the very best. Drawn at his own height. Everything that reckons with a man's motion uses it, not his top speed alone: the ground a defender can really make to where a pass is going (from how fast he is already coming at it, up to his speed by his acceleration; going the other way, he stops and comes back first) decides whether a receiver is open, who covers the throw and who is near at the catch; where a receiver will be, and where his route should be on time, is his route run on in his own motion (up to speed, round each break by his turn and plant), and a route that runs on (go, seam, post, corner, slant, cross, drag) runs on the way its last leg goes. A pass travels 20 to 30 yards a second by the passer's arm (tuning `zip`, `zipArm`). As built over 40 games: about 272 yards a side, 62% of passes caught, sacks 3.7% of dropbacks; runs 2.1 yards a carry into a stacked box, 2.9 against zone or man. | Auto (`tests/gridiron.mjs` GM-40; `node tools/grid-drills.mjs [team]`) |
| GK-36 | **The punt aimed by its call**: the coffin corner out of bounds at the 6; the pooch dropped at the 8 with back spin; the everyday punt (spread, directional, rugby) as far as his leg gets it only when that is short of the goal line, and from closer in dropped inside the ten (the 9) with back spin, never boomed through the end zone. The directional and the coffin corner go to a sideline (a few yards in from it, the closer the better he kicked it). His leg decides how far he can get it; his matchup with the kick how close he comes to the aim (won: on it; nothing in it: long by what his technique leaves; turned on him: short, hooked, out). | Auto (report) · Lab |
| GK-37 | **Plays that lose ground are learnt from**: every practice rep (camp, the preseason, each week) is tallied by play and situation class (down, distance short/medium/long, own end/middle/red zone), whether it lost ground (a loss of yards, a sack, a pick). A play that loses ground in a situation class 40% of the time or more over 6 reps or more is kept out of that class (it still runs where it works; never when nothing else is left). A play losing ground somewhere is reworked in the next weeks' practice: its timing quicker (routes 72% as deep, a step less in the drop) and longer (routes 125% as deep), each repped against the same calls, and the best kept if it does better than the play as drawn; a play taken on reworked is judged afresh. What a staff has learnt is pinned with each game so it replays as played. | Auto · `tools/book-camp.mjs` |
| GB-24 | **The down and distance on the grass**: the line of scrimmage (dark) and the line to gain (bright) across the field under the players, at their own width however far off, on the line-up, the snap, the whistle's shot and the walk back and up; not in a replay or on a kick; no line to gain at goal to go. | Lab |
| GB-8d | **The booth names the right men**: the play by play, the calls and the bug's story read who was on the field for that snap (its personnel and its package, `e.lu`), not the base lineup (102 of 115 snaps in a game had a substitution the booth had been missing). | Auto · Lab |
| GB-8e | **A team as the booth says it**: its city or its mascot, never both and never the letters on the score bug, one or the other by the line. | Lab |
| GB-20c | **Back right away**: the whistle's own shot is the first of the walk back (the men already turning for their side, those down getting up); the personnel for the next snap changes on both sides as it is called (on from their own side of the ball, off to their sideline). A flag's shots hold the field as it lay. | Auto (GA-7) · Lab |
| GB-3a | **Joining a gang tackle**: a man more than a stride from the pile runs in on his feet and only his last stride is the dive onto it, a body's width round the man under him and a layer higher. | Lab |
| GB-3b | **Nobody slides in a held pose**: a man covering ground faster than a walk while stood, set or in his stance has his feet going (the run, by his pace). | Lab |
| GB-25 | **The field goal's protection faces the rush** (downfield) and the rush faces the kick; nobody turned to the camera for the ball behind him. | Lab |
| GK-9a | **The heave among many hands**: those under the ball as it comes down (in reach with their leap) go up for it together; nothing in it among so many hands, it comes off them to the grass unless the receiver wins it from all of them, and then the man on him still contests it. | Auto (GK-9: 2–20% scored) |

**As built**:
- **Calibration** (`node tools/grid-drills.mjs`): top speed 7.42 … 10.4 yd/s, acceleration 5.0 … 11.9 yd/s², the turn and
  plant 9.15 … 15.3 yd/s² (the first step from a standstill is acceleration's alone). Averages by position: WR 4.36 s, CB 4.51, RB 4.47, TE 4.56, OLB 4.74, QB 4.97, DE 4.91,
  OL 5.15–5.21, DT 5.12, K 5.41; three-cones 6.8 (WR, CB) to 7.7 (OL). The game's points went from 29.5 to 35.8 a game
  over 16 games; the heave from midfield is scored 17% of the time.
- **Punts** (24 games): touchbacks from the 50 on fell from 36 of 58 to 1 of 50; downed inside the ten 18 → 50.
- **Learning**: a team in 10 weeks of practice keeps about 80–100 plays out of a situation class each and has reworked
  8 of its pass plays (quicker or longer).

**Interpretations to confirm (Stage 35)**: the slowest three-cone is taken as about 8.8 s (the slowest at the combine);
the 40 range is a straight line from a three-point start, no pads (in a play a route's turns, a jam or a bump slow him
further); height and weight are not on the roster screens yet; a play is kept out of a situation class, not out of the
book; the rework is the play's timing (route depth and drop), not new routes; the down and distance lines use the
picture's two extremes (dark and bright) in place of a broadcast's blue and yellow.

## Stage 36 — The 9 December (evening) list

| ID | Requirement | Check |
| --- | --- | --- |
| GR-18a | **No timeout to get out of a call**: a staff eats a bad call rather than spend a timeout it may need late; timeouts are only the clock's (late in a half: the defence behind stopping it, the offence saving time, after a big first down chasing, setting up the winning kick, icing the kicker). Measured before: about 10 a game, most of them in the first and third quarters. | Auto · Report |
| GB-5c | **A kick as the networks shoot it** (15 December, the owner: the cut to behind the returner was a video game's camera, not a live game's): the main camera stays with it from the snap, panning with the ball up the field and opening out a little while it is high (the ball may leave the top of the picture a moment, as on air), so the ball, the returner under it and the coverage coming down are one picture; it comes back in for the return. The end zone's camera behind the returner is the replay's. Punts and kickoffs. | Lab |
| GB-2a | **The huddle's bodies fit together**: each man in the ring hands on his knees, bent in at the hips, head up to the passer; the passer stood in the mouth of the horseshoe facing them, his back to the line. Every body is capsules at its own height and flesh (the trunk, the pads, the helmet, each bone), and the ring is the tightest where no two men press into each other past pads squashing (3.5 cm), none of anyone's limbs through his own body, every joint in its range. | Auto (`tests/animation.mjs` GB-2a) · Lab |
| GS-7 | **What the plays do, per game** (`node tools/grid-plays.mjs [weeks] [camp games]`): a season played as the browser plays it — camp, the preseason, then weeks of random matchups with each side's week of practice against its opponent's film and its lessons (GK-37) before the game, every game logged as the tape — and per side per game: runs and passes that worked and that failed (a run of 1 yard or less, a pass under 3 yards: incomplete, sacked, picked, short), runs of 10+ and passes of 20+, first downs, third downs tried and converted, the spread of each (10th, median, 90th) beside the mean, and how varied the calls were (concepts, formations, personnel groups, the share of the most-called concept). | Report |

**As built (GS-7, 72 games: 6 weeks of random matchups of the 24 after camp and the preseason)**, a side per game:
runs 27.8 (14.6 worked, 13.2 failed: 47%; 1.5 of 10+ yards); passes 28.8 (14.6 worked, 14.2 failed: 49%; 3.0 of 20+);
15.0 first downs; third downs 5.1 of 12.9 (40%); 19.1 points, 281 yards on 56.6 plays. The middle game (10th / median /
90th): runs failed 9 / 13 / 17, passes failed 9 / 14 / 20, runs of 10+ 0 / 1 / 3, passes of 20+ 1 / 3 / 5, first downs
10 / 15 / 21, points 7 / 19 / 31. The calls: 20.6 concepts, 21 formations and 7.4 personnel groups a side a game, the
most-called concept 15% of snaps. Learnt by week 6: about 11 plays a team kept out of a situation class, a rework taken
on by one team in five. Against football's own (about 3 runs of 10+ and 20 first downs a side a game) the runs fail too
often and break too seldom.

**On the passer's aim** (the owner's question): the pass is aimed at where the receiver will be (GM-27a, GM-13b), and
whether it gets there is the throw's own matchup (GM-28): the placement against the receiver expecting it, read, turned
round, won or nothing in it (off him by the ground he makes in the part of the air time it was out by), hurried with a
man on him (off, any way), the duck and the chop at the arm (GM-13c). Measured over 12 games (701 throws): 11% thrown
off target by the matchup, and of those thrown on target 57% still come down more than a yard from him (38% one to two
yards, 19% more: a bump, the cover, the route not run as drawn), where the adjustment decides them. The Stage 35 note
said only where the ball is aimed.

## Stage 37 — The 9 December (late) list

| ID | Requirement | Check |
| --- | --- | --- |
| GM-3a | **A win gets what the move was after**: the winner of a shoot moves the man (or gets past him) by at least half of the move's whole ground; his number in the move against the loser's decides only the other half, so a won block always opens something. | Auto · Report |
| GM-9e | **The blockers' win moves the man where they want him**: power drives him back off the ball, the reach (speed) and the scoop (agility) seal him away from the hole along the line, leverage (technique) some of each; the block goes with him, so the hole opens beside them. | Report |
| GM-9f | **No tackle out of a block**: a man in a block cannot tackle the runner going by him; only one who has just turned the block round (in the last shoot, within 0.6 s) comes off it on to him. | Auto · Report |
| GR-14c | **A punt that comes down bounces**: off its points, each hop lower at its own odd interval, out to where it stops (a touchback into the end zone, the coffin corner and the directional kick down inside the line and bounced out, a shanked one out, one let go rolling on); the punter's spin leans it (back spin checks, a dead ball pops and sits, end over end runs on, a slice runs sideways) and never steers it: every bounce scatters it. | Auto (GR-14c) · Lab |
| GB-3c | **Joining a pile at his own pace**: the speed a man has is the engine's as the tackle goes in, never one put on him. Running (3 yd/s or more), he carries on at that pace to his place on the pile, on the side he comes from, and only the last stride (0.6 yd and more) is the dive, forward the way he was going; from a walk or a stand he steps in and goes down on to it. | Lab |
| GB-3d | **The pose is how he really moves**: stumbled or beaten but still going (3 yd/s and more), he runs; a dive only from a run, never a stand; the tackler launches only from a run with a yard or more to cover, the dive carrying his body along at the speed he left his feet (a straight line, not eased), else he wraps and goes down; anyone lying while still moving is still going over. | Lab |
| GB-3e | **Knocked over is not a dive**: a man put down by a collision or a block, not a tackle he made, goes down on his back the way the hit took him. | Lab |
| GB-9b | **The run-out as a home broadcast does it**: the visitors out first, together; then the home side's starting unit (the offence when it takes the opening kickoff, else the defence) one at a time out of the tunnel, through a line of the men already out clapping him through, each with his number, name, position and side over the picture and the booth's call; then the rest of the home side together. | Lab |
| GB-9c | **The starters in the first drives**: before a side's first snap its offence, and the first time each defence takes the field, introduced one man at a time (his picture, number, name, position, the side and the unit), the clock stood while they are on. | Lab |
| GB-9a1 | **The anthem's faces at their heads' height**: the three tight shots framed on the face and shoulders, not the chest. | Lab |
| GS-7a | **The report's game picture**: turnovers, punts, drives, drives without a first down and three-and-outs (no first down, then the punt) beside the rest; every stat with its mean, its lowest and highest game, the 10th / median / 90th and the best and worst team's average; `--overrides <file>` plays it with a build-mode export's tuning, as the browser that made it does. | Report |

**As built (Stage 37, `node tools/grid-plays.mjs 6 20`, 72 games)**, a side per game, stock against the owner's build
export (`--overrides`: its run-block and tackle tables, `runblock.pow` LCEE, `runblock.agi` CLEE, `tackle.pow` LCEE):

| | stock | the owner's build |
| --- | --- | --- |
| runs failed (1 yard or less) | 9.7 of 28.2 (34%) | 11.6 of 27.8 (42%) |
| runs of 10+ | 2.8 (0 … 8) | 1.8 (0 … 8) |
| passes failed (under 3) | 12.9 of 27.6 (47%) | 13.4 of 28.0 (48%) |
| passes of 20+ | 3.0 (0 … 8) | 3.0 (0 … 9) |
| first downs | 17.2 (7 … 33) | 15.7 (5 … 24) |
| third downs | 5.3 of 11.8 (45%) | 5.1 of 12.4 (41%) |
| turnovers | 1.4 (0 … 6) | 1.2 (0 … 5) |
| punts | 4.2 (0 … 10) | 5.2 (0 … 11) |
| drives / no first down / three and out | 10.9 / 3.9 / 2.5 | 11.4 / 4.8 / 3.3 |
| points | 23.1 (0 … 59) | 19.3 (0 … 45) |
| yards | 330 (159 … 566) | 288 (115 … 487) |

## Stage 38 — The 9 December (evening) blocking list

| ID | Requirement | Check |
| --- | --- | --- |
| GM-9g | **A blocker's move by how he is moving**: stood (the base block, the down block, the man over him) he brings technique, agility and power and no speed; on the move (a puller, the reach, the wrap round, the kick out) speed and power, so the line's moving parts hit with what their motion gives them and a pulling play is sound and strong by its make-up. | Report |
| GM-9h | **A double team**: each of the two picks his own move by his own numbers; the same move as the other's lands as one effect half again as big, a different move lands both effects; the man doubled has no counter against two (at best he holds his ground). | Report |
| GM-9i | **An escape from a run block frees him, moved**: nobody won it, so he gets off the block, but it has moved him away from the gap the line is securing, by the blocker's move as far as their PAST in it decides (the blocker's number moving him, his own holding his ground: no tuner value of its own), and he needs his own reaction to get going again; he has to come back to the hole, so the free man at the point of attack is the backer the play leaves unblocked. A man still in a block cannot make the tackle (GM-9f). | Report |
| GS-8 | **Tackles for loss and passes defensed** are each player's (a sack is a tackle for loss, as the league counts it; a pick is a pass defensed): in the game's lines, the box score's player of the game, the Stat Network's defense page (TKL TFL SK PD INT FF) and the season's defense columns. The plays report (GS-7) shows each defence's, and **when**: the runner through the line from the snap, the first read's catch, the second read's and the check-down's (mean, 10th / median / 90th). | Auto · Report |
| GB-3f | **A tackle from where he stands is not a dive**: in place the tackler drives the man back out of his stance (power), wraps him and turns him down (technique) or spins him down (agility), the two going over together; low from a stand he goes into the legs driving; the dive is only the flight of a man who launched from a run, and it ends at the hit. Missed from a stand on power, he is knocked back on his feet, not laid out. | Auto (GB-3f) · Lab |
| GK-29a | **The whole book to browse** (Build → Playbook): under the drawn plays, the league's book listed whole, the offence grouped by concept, the defence by front, the special teams by unit, each group opening to its plays (its personnel and formation beside each); a team picked shows only that team's own book (GK-34); search still narrows it. A book play opens drawn on the field where its formation puts each man, with what it is for, what it beats and what beats it, its situations, whose books it is in, *Try it* against every defence as your own plays are, and *Copy* to change it. | Game |
| GS-7b | **One game sheet for every report** (`tools/grid-gamesheet.mjs`): the balance report (`npm run report:gridiron`, every pairing of the 24, no practice) and the practised season (`tools/grid-plays.mjs`) print the same sheet: runs and passes worked and failed, runs of 10+ and passes of 20+, first downs, third downs, turnovers, punts, drives, drives without a first down, three-and-outs, tackles for loss and passes defensed, sacks and picks, runs through the line and stopped short, catches by read; each with its mean, lowest and highest game, 10th / median / 90th and best and worst team; then the rates, completions, sacks and picks, yards a carry by the defence's call, who makes the run tackles (and those for a loss), the timings and the calls' variety. | Report |
| GB-4h | **A replay is the action, start to resolution** (replacing the slowed looks of GB-4b, GB-4f and GB-4g): every replay runs from where the action starts (a pass from just before the throw, a run from the handoff, a sack from the rush getting home) through to how it was resolved (the catch into the tackle or the score, the tackle), never the wait at the line or the walk about after; the last play again between plays at its own speed from the end zone, as much of it as there is time for, the end kept; a big play once at its own speed and then one short slowed look round its biggest moment (half speed, a beat either side); the second slowed moment withdrawn; an earlier play and the drive's moment at their own speed, close from the field's level; the catch on the boundary at his feet kept. Measured over a game: replays 863 → 496 s, slow motion 628 → 83 s. | Auto (GB-4h) · Lab |
| GR-10d | **Interference from the beaten cover too**: at the catch point a cover who did not win it (nothing in it) and whose discipline is worn below his bar (GR-10c) may grab the receiver, his hands against the catch; won, the ball comes down (a pass defensed) and an official who saw it throws the flag. Before, only a cover who had won at the ball by power could interfere: 5 flags in 120 games; now about 0.4 a game. | Auto (GR-10) · Report |

**Which of the owner's build's lines moves the run game** (40 games each, stock tables but the one): `runblock.pow`
LCEE (agility turns round a power block) runs 3.1 yards a carry against 3.9, 41% failed against 37%, TFL 9.7 against 8.2;
`runblock.agi` CLEE 3.7 and 37% (about stock); `tackle.pow` LCEE 4.1 and 34% (it helps the runner); all three 3.0 and 42%.
The stood lineman's block is mostly power (GM-9g), and a block turned round sends the man straight to the ball (GM-8).

**As built (Stage 38)**: over 40 games runs gain 4.0 yards a carry against a zone or man and 3.7 into a stacked box
(football's about 4.3); run tackles by the backers 48%, the line 28%, the backs 22%; 10% of runs for a loss (7% by the
line). A double the man only holds stays on him (only a single block is escaped). Dives drawn in place: 3 of 74 frames
(from 286 of 460). Over 72 games (`tools/grid-plays.mjs 6 20`), a side per game, stock / the owner's build export: runs
failed 34% / 43%; runs of 10+ 2.4 / 1.6; passes failed 48% / 47%; passes of 20+ 3.0 / 3.2; first downs 16.4 / 15.5;
third downs 46% / 43%; turnovers 1.3 / 1.5; punts 4.5 / 5.1; three-and-outs 2.5 / 3.1 of 10.7 / 11.4 drives; tackles for
loss by its defence 7.8 / 8.6 (sacks among them); passes defensed 2.9 / 3.4; points 20.2 / 19.9; yards 308 / 294. From
the snap: the runner through the line 1.5 s (1.1 … 2.0); the first read's catch 2.2 s, the second's and the
check-down's 2.8–2.9 s.

## Stage 39 — The snap belongs to the offence (9 December, night)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-12d | **The get-off**: the offence knows the count, so it is off with the ball; every defender moves when he sees the ball move (his reaction, his PAST in reading) and is in his stance till then. A man down at the line (and any rusher) is off with the ball only by guessing the count: his reading against the passer's cadence (the *check* shoot): won, he times it; turned round (a hard count), he is caught leaning and goes late; else on his reaction. A man already moving at the snap (with a man in motion) carries on. | Report |
| GM-12e | **They meet where their motion takes them**: when a block, a rush or any contact starts, the meeting point is set by how fast each was coming at the other: the man coming harder covers the ground, a man stood or set is met where he is. On a run the line fires out and meets the front at or past the line (over 12 games: 97% of run blocks past the line, about a yard and a quarter on the defence's side); on a pass the rusher comes to the set blocker (the pocket a yard behind the line). Before, every pair was pulled to the middle of the two, so a man in his stance lurched forward into the block. | Report · Lab |
| GM-12f | **Pass protection stays at home**: a blocker protecting the passer goes no further than a yard past the line of scrimmage until the ball is thrown (the ineligible man downfield), digging in for the rush rather than going after it. | Report |

## Stage 40 — Calling the play that beats what is coming (10 December)

The owner's direction: the play is picked for how well it is expected to do against what the other side is expected to
call, judged from what that side has called before and from the teams' own outcomes, not from rules of what is
hypothetically good; both sides read the situation the same way and each knows the other knows it; the defence reads
the personnel coming on; no count of runs and passes on the sheet. This replaces GK-14's filter as a rule of what may be
called, GK-26's ranking and its runs-to-passes split, and the call matchup's roll for the offence's guess and the
defence's family (`js/sport/gridread.js`).

| ID | Requirement | Check |
| --- | --- | --- |
| GK-40 | **What they will call**: each side expects the other's calls in proportion to what it has called in this kind of situation (down, distance short/medium/long, the field: GK-37's class) on its film (the last three games kept, GL-9) and today (each of today's snaps counting double), over a prior of the situation's own say worth four snaps: for the offence's read of the defence, the down's weights on the defence's families (box, zone, man, blitz, prevent: what the down says, as before); for the defence's read of the offence, the families of play (inside run, outside run, quick, deep, screen, play action) the league's book has for this situation. | Auto · Report |
| GK-41 | **The defence reads the personnel**: it sees the offence's personnel come on (nobody changes twice), so it expects only that personnel's plays (its film in that personnel, today's, the book's in it), and calls from the packages that answer it (GK-32). | Report |
| GK-42 | **What our call is worth against each**: the offence: each concept against each defensive family at this down and distance (1st, 2nd, 3rd/4th; short, medium, long); the defence: each cover against each family of play the same way. From the team's own outcomes: the week's practice against the other side's film (GL-4, the reps' worth: made what the down needed and a twentieth of the yards) and today's snaps, each over a prior worth three reps: the kind of play's own record at this down and distance (practice and today), the men the play is for (their PAST), the week's grade of the play, and the call table's word on it against that family (beats it, beaten by it). | Auto · Report |
| GK-43 | **The sheet and the call**: each call's worth against what is expected is its worth against each thing they may call weighed by how likely each is. The offence's sheet is the best four plays of one personnel group (the group whose best four are worth most), each its own concept; the defence's the best four calls, each its own front and cover. One of the four is called (each is expected to work). No count of runs or passes: if the four best are runs, four runs. | Auto · Report |
| GK-44 | **What a side will not call whatever it expects** (the only rules left): the heave only on the last play, nothing on the last play but the heave from out of range; no route with no room behind the defence; the big groups (13, 23, 30, 31, jumbo, goal line) only for two yards or less, the goal line or running the clock; the inches plays only at a yard; behind late, the clock has to stop (passes, short-yardage runs, draws); ahead late, it has to run (runs, the quick game on third down); prevent only for the clock and the heave. A play the staff has seen lose ground here in practice (GK-37) is still kept out. | Auto |

The passer's check at the line (GK-10, GK-28) and the defence's are unchanged: they answer what the look shows.

**As built (Stage 40, `node tools/grid-plays.mjs 6 20`, 72 games)**, a side per game: runs 17.3 (failed 32%, 1.1 of 10+,
4.0 yards a carry), passes 43.0 (failed 52%, 5.6 of 20+; completions 68%, sacks 10% of dropbacks, picks 4%); 19.4 first
downs; third downs 41%; three-and-outs 2.9 of 13.2 drives (22%); 27.4 points, 356 yards on 60 plays. The run share by
team runs from 5.8 to 29.5 a game. Runs called by down and distance: 1st and long 29%, 2nd short 52%, 2nd long 25%, 3rd/4th
short 48%, medium 20%, long 7%. The calls: 17.8 concepts a side a game, the most-called 19% of snaps.

## Stage 41 — A real pocket and real lanes (10 December, afternoon)

The owner's direction: a win or an escape on the pass rush is too big a thing for the pocket, and a run's holes are being
filled; a double team should win much more and never lose, there should be chips and assists even with no double drawn;
a counter is another matchup, not freedom; getting off a block whose man is between you and your target is a series of
wins; the bodies are small (bigger for the biggest, smaller for the small and short) and the reach a moving man engages
from never more than his shoulders' half-width past his body; a rusher at the passer from a block can go for him (a
miss is costly, his play not being on the blocker); the passer feels the rush (pressures and hits counted); yards after
contact and broken tackles counted. No new tuner values.

| ID | Requirement | Check |
| --- | --- | --- |
| MX-10b | **Each man his own**: two or more on a side of a matchup each pick their own play or counter by their own numbers; the one must answer every play (the engagers' best stands) and the engagers beat every counter (the engaged's best stands). A double team's man has no counter (GM-9h), so a double is a win or nothing: measured over 16 games, a run block doubled 63% won (25% with one pick for both), a doubled rusher 12% (39%). | Auto · Report |
| GM-31f | **A body is its shoulders**: half his shoulders' width in pads, from his height and weight (about a quarter of his height across, more with weight, pads on top: 23 inches for a 6-foot, 200-pound man, 27 for a 6-foot-5, 320-pound lineman), in place of power's ring. **His reach** as he comes at a man is his body and, past it, up to his shoulders' half-width again, by how fast he is coming at him (a quarter of it stood, all of it flat out) and his power. A man steering round a team-mate goes only as wide as their two shoulders need. Two **ram** when both are coming at each other at half their top speed and more. | Auto · Report |
| GM-3b | **A win is a step**: in a block, a rush and the rush on the passer the winner's ground is the width of his own shoulders (his number in the move against the loser's still deciding half of it), so getting past a man takes a series of wins; a man is past (free) only once all of him is out of the holder's reach, along or beside him. A tackle's ground is the move's own as before. | Report |
| MX-23b | **An escape through a man in the way is not a way through**: a defender who escapes a run block or a rusher who escapes his protector, with the blocker still between him and where he is going, stays in it (only their weight leans: the pile or the pocket moving by their power); an escape from a man no longer in the way parts them (MX-23, GM-9i) as before. | Report |
| GM-8a | **A counter is not freedom** (replacing GM-8's straight to the ball and GM-9f's exception): turned round, the defender has the ground and the next roll, still in the block; he is off it only once out of the blocker's reach, and never tackles out of a block. | Report |
| GM-9j | **The chip**: a run blocker whose man is taken puts a hand on the next block in his reach on his way (a double for a moment), and goes on up as the combo rule sends a double's second man. | Report |
| GM-13e | **At the passer from the block**: a rusher in a block with the passer in his reach goes for him (his rush against the passer): got him, he is on him (the rush on the passer, GM-13), the blocker still on his hip; missed, his play was not on the blocker, who has him for a step his own way. | Report |
| GS-9 | **The rush and the run, counted**: a **pressure** is a defender with the passer in his reach before the throw (on him from a block or free, the rush on him, a man on him as he throws); a **QB hit** is a man on him as he throws, and every man in on a sack. A runner's **yards after contact** run from where the first tackle met him; a **broken tackle** is a tackle he came out of (made to miss, spun, stiff-armed, outrun, hurdled, a trip kept). Each man's in the box score, the Stat Network (PASS RUSH: PRS QBH SK TFL; AFTER CONTACT: CAR YCO Y/C BT; QB PRESSURES and QB HITS in the summary), the Sport Network's leaders (YCO and BT for rushing, PRS and QBH for defense), the season's columns, the booth's play by play (*Moss is on Hale!*, *Hale takes a hit from Moss as he lets it go*, *Bruno drags them for 4 more*) and the game sheet. | Auto · Report |

**As built (Stage 41)**: in the balance report (24 games, no practice), against the build before it: runs 7.0 yards a carry (3.9), 3.6 before the first contact and 3.6 after it; runs failed 20% (31%); the passer pressured on 18% of dropbacks and hit on 9%; sacks 8% (8%); completions 58% (62%); interceptions 6% (5%); about 31 tackles broken a side a game; 65 points a game. Where the run game's yards came from (12 games each, every change but one): the counter no longer freeing the defender and the escape through the blocker no longer freeing him each about +0.5 to +0.7 a carry; the smaller bodies and reach about +0.3; the doubles about +0.2; the step about −0.9 (a smaller win than before). Before, half of every single run block's shoots (its escapes) freed the defender, moved: that is what had been filling the holes, more than the collisions. Two checks now fail and are left failing as the measure of it: GR-5 (a screen goes for 7.5 yards against the blitz and 9.5 against a zone: the screen's wall holds as a run's line does) and GK-9 (the heave from midfield scored 1.3% of the time, every man in the crowd now his own hand up for it). A ram is now two coming together at half one man's top speed and more.

**Stage 41, second pass (the owner, 10 December, evening)**: escapes disengage again (MX-23b withdrawn): an escape parts the
two, and a man who then keeps clear of his blocker is free to tackle (a run block's escape moved by the blocker's move as
GM-9i has it; a rush's carried on by his momentum as MX-23 has it). And:

| ID | Requirement | Check |
| --- | --- | --- |
| GM-10b | **The runner's blockers in the tackle**: a team-mate of the runner on his feet and not in a block of his own, with the tackler in his reach as the tackle starts (the man who was blocking him, or anyone there), is in the tackle on the runner's side, his own counter beside the runner's as a double team's is (MX-10b), bringing his blocking: the runner slowed in it, not so often put down. | Report |

As built (24 games, no practice): runs 6.9 yards a carry, 3.1 before the first contact and 3.9 after it; runs failed 23%;
the passer pressured on 20% of dropbacks, hit on 11%, sacked on 10%; completions 60%, interceptions 6%. Who meets the
runner first (16 games): a lineman on 28% of runs, half a yard past the line, the run ending at 2.5 yards; a linebacker on
55%, at 2.6 yards, the run ending at 6.7 (four yards after him, where it was two before Stage 41: a linebacker's tackle
alone has to be won twice, wrapped and then down, while the runner drives on, and fewer of his team-mates are off their
blocks to join it); a back on 16%, at 8 yards. GR-5 passes again; GK-9 (the heave, 1%) accepted by the owner: its check now asks for a long shot, not a few in a hundred.

## Stage 42 — The clean tackle, the backer's fit, the passer's legs (10 December, night)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-10c | **Three tackles**: a **sure tackle** is a clean one, the tackler with nothing in his way (none of the runner's men in it, not off a block within his reaction) and head on (the runner coming at him, he squared to the runner: going at him, or set). In it ~~the runner's momentum is gone but for what his power over the tackler's keeps~~ (Stage 80: GM-10e, the same numbers with their frames on them); an escape stalls him where he is (only his power over the tackler's moves it on); a win puts him down on the spot (no second phase); no hurdle out of it. A tackle **off the angle** (from the side or behind, or not squared) is the tackle as before; one **with the runner's men in it** (GM-10b) is the weak one, their counters in its rolls. | Report |
| GM-15a | **The backer fits the gap**: after his read he goes to where the back's way meets the line, a yard on his own side of it, looked at again every tick (going round the blockers he is not after, GM-30), to meet the back in the hole; with the gap filled by one of his own, the back not coming to it, or the runner through the line, he searches and pursues (the angle to the runner). | Report |
| GT-1a | **The passer's legs**: most passers run as a linebacker does (the 40 in 4.7 to 5.0), about one in four as a back (4.55 to 4.7), one in twenty faster still; a passer's running is trained as much as a linebacker's and more (`gridteams.js` TRAIN). | Auto (`tools/grid-drills.mjs`) |
| GM-13f | **Eyes or feet**: a read in the pocket comes on slower the faster he is moving (at a fraction of his top speed, his read that much later), and out of the pocket still looking to throw he runs at seven tenths of his pace and looks down the field a beat at a time (his reaction and turn, longer the faster he goes; the first a beat after he gets going); tucked and running, he goes flat out and reads nothing. | Report |

**As built (Stage 42)**: in the balance report (24 games, no practice): runs 5.9 yards a carry (6.9 at the end of
Stage 41), 2.7 before the first contact and 3.3 after it; runs failed 30%; completions 65%, sacks 7% of dropbacks,
interceptions 5%; the passer pressured on 15% and hit on 8%. Over 16 games a sure tackle is the first or a later tackle on
a quarter of runs; a backer is the first to the runner on 57% of runs, at 2.1 yards, the run ending at 4.8 (6.7 before).
Over 10 games the passer gets out of the pocket on a quarter of dropbacks and runs with it on one in ten (none before:
out of the pocket he had always found a man open at once), sacks 7.2%, interceptions 2.6% of dropbacks. The 40s: passers
4.51 to 5.00, most 4.75 to 4.95 (linebackers 4.68 to 5.02).
GR-3's lean by down and distance is withdrawn with GK-2 (its check removed). A rusher going for the passer from his block is its own move (`reachqb`), no longer drawn as a tackler's dive; a sure tackle is never drawn as a dive; a dive's flight ends where it got hold of him, and a man diving on to a pile goes at the pace he left his feet. GK-9 (the heave, 1%) still fails.

## Stage 43 — The trip, the fall (10 December, night)

| ID | Requirement | Check |
| --- | --- | --- |
| MX-26a | **A won tackle is a man down** (replacing MX-26's balance roll on a won trip, and the trip's own matchup table): a tackle from the side or behind won at the legs (the trip, the ankle tap) puts him down. **Keeping his feet** comes only when he gets out of a tackle at his legs (a low tackle or a dive he escaped clear of or turned round): gravity takes him one way (from behind it launches him: speed; from the side it spins him: agility; head on his weight goes over the top: power; a dive by its own move) and he answers it as a shoot is answered, his own pick by his numbers in carrying: only the answer in gravity's own move keeps him up (his feet faster than he falls, the spin fixed, power against power), any other and he is down. No threshold, no pull to tune: the outcomes decide, his numbers only lean his pick. Kept, he stumbles on slowed, and for a moment can only brace against the next man. The hurdle's landing is the same, by agility. | Report |
| GM-31e | **Down to go low**: a man who went for the legs (the trip, the ankle tap, a low tackle) or dove and missed is on the grass until he gets up. | Report |
| GM-10d | **A grab from the grass**: a runner on top of or into a man on the grass who faces him (the runner coming at him) is in a weak tackle with him: from the ground only his arms (agility and technique, no power, no speed); won, the runner is down; not won, he cannot hold him, and it is the runner's feet against gravity (head on: power, MX-26a). | Report |
| GM-36a | **The fall forward** is as far as the speed he had going forward when he began to fall carries him in the time a man takes to fall (the ball at his chest, under gravity), never more than his own length; a man stood still gets further only by fighting forward. A hit head on drives him back (the ball at his forward progress). | Report |

**As built (Stage 43)**: before it, about 35 trips a game ended in the runner keeping his feet three times in four (the
won tackle turned into a balance roll he mostly won) and each counted as a broken tackle. Now (12 games) a runner keeps
his feet after about one clip in sixteen, the next man to him always another; a grab from the grass comes up about
once a game. In the balance report (24 games): tackles broken 12.9 a side a game (31.7), runs 4.8 yards a carry, 2.9
before contact and 1.9 after; completions 64%, sacks 8%. GR-5 (a screen beats the blitz) fails again: screens go for
10.3 against the blitz and 11.4 against a zone. In the picture a dive's flight ends where it got hold of him (however
long the tackle then took), a lunge of under a yard is a reach, and only a man who launched is in the air.

**The checks (10 December, the owner)**: the tests no longer hold the game to expected rates (points, plays and yards a
game like football's, a side priced at 80% winning most, a run doing better against a lighter front, a screen beating
the blitz, the heave's scoring share, long kicks missed more, tired sides drawing more flags, the box on short yardage,
passing when behind late, injuries a game): outcomes are opportunities seized or missed and the chain of rule-based
resolutions after them, not numbers to tune to. The tests check the rules (the field, the clock, the downs, the scoring,
the calls being made, the matchups happening, determinism, the broadcast's order); the report shows the numbers.

## Stage 44 — The hurry-up, the passer under duress (11 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GK-16a | **The hurry-up is the coach's temper** (replacing GK-16's 'a side not moving the ball'): it rises a notch with each of his offence's three-and-outs, each score against him and each drive of his that ends without points while he is behind, and goes back to nothing when his offence scores. At the start of each drive the higher it has risen, and the more aggressive the team by nature, the likelier he goes no huddle for it (the 'tempo' matchup). Behind late the two-minute drill hurries anyway (GK-6). | Report |
| GM-13g | **Under duress**: before he is hit, a rusher he sees coming at him (in front of him, in his look, past his block or past the whole protection with nobody between them) or a block pushed into him (the rusher in it in reach of him) puts him under duress, once for each man: a matchup, his ways out against the rusher. Power: tuck it and run; agility: spin or juke the man; speed: throw to his read now; technique: the check-down. Won, it is done well (the throw on time, the run started, the man beaten); turned round on him, a throw goes off by the most a shoot's margin can be and a run or a juke is the rusher's (the rush on him); nothing in it, a throw goes away (the only throw-away that comes of it) and a run or a juke is still in it. The out-of-the-pocket throw-away when a man is near is gone. | Report |

**As built (Stage 44, 24 games, no practice)**: snaps 127.5 a game (138 before; the NFL about 127), from 109 to 149;
thrown away 3.2 a side a game (10.2); the passer under duress on about half his dropbacks, at 1.5 seconds on average;
completions 52% under pressure and 65% clean (58% and 64% before); interceptions 1.6 a side (7% of attempts: the
throws turned round under duress); time to throw 1.6 seconds, a play 3.1 seconds from the snap to the whistle;
no-huddle snaps about 16 a game.

## Stage 45 — Pace by the room, the beat played out, the dive by the body (11 and 14 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-45a | **Getting up to speed takes time**: a man's drive is all his power's from a standstill and falls away as he nears his top speed (the sprinter's curve: speed = top × (1 − e^(−t/τ)), τ = top speed ÷ acceleration), so the last yards a second come slowest; replaces the constant acceleration of GM-40. The calibration is re-solved against the same drills (the 40 at 4.2 s best and 6.0 s slowest, the three-cone at 6.28 s best and about 8.8 s slowest): acceleration 11.3 to 25.9 yards a second each second at a standstill (τ 0.66 s at the slowest, 0.40 s at the best), the turn and plant 8.6 to 15.0. The ground a man can make to a spot (who covers a throw, who is near at the catch) is reckoned on the same curve. | Auto (GM-40 drills); `node tools/grid-drills.mjs` |
| GM-45b | **Pace is the room in front of him**: no man runs faster than he could still pull up (by his plant, agility's) short of the nearest man in his way, over and above that man's own pace going the same way (he can follow a man at the man's pace). In his way: a team-mate, a man of the other side he would go round (GM-30), and for the ball carrier a block in his way (the man coming to tackle him he runs at: that is a tackle, not room). A man he is already up against is the bodies' business (GM-30: they slide round each other), not his room. Full speed only in open field; in traffic the quick-footed (agility) are the quicker. | Report (speeds by position) |
| GM-45c | **What a beat decided is played out before the next**: the ground a matchup's step gave or took is run, walked or driven by the men in it, each at his own pace in a contact (0.7 of his top) on his own acceleration, and the next beat comes no sooner than the last of them gets where it put him. The beat's own time is never shortened; anything from outside it (a man joining, the whistle) can still cut in. | Report |
| GM-45d | **The dive, as the body does it**: on leaving the ground his centre of mass keeps the speed he took off with, and he is in the air as long as it takes it to fall from his hips (0.53 of his height) to the grass. Taking off at a sprint costs him 1.37 yards a second (1.25 m/s) at his top speed, less the slower he goes; from a jog or a standstill the push-off is a burst (his first step's gain). Past his centre his hands reach his layout (arm snap and torso turn): 0.57 of his height at the least agile to 0.76 at the most (3.5 to 4.7 ft for a six-footer). A dive lands where the man he dives at will be when it comes down (where that man is going over the flight): he dives only when it reaches him there. So in a chase at equal pace he can only lay out from about his arms' length (from further back he would land on nothing, so he keeps running); at an angle he dives to where the runner is going. Replaces GM-31e's dive (a tenth of a yard for each yard a second). | Report (lunges) |
| GM-45e | **When he goes for him, by the angle**: a runner coming on at him (head-on or across him) he commits to as the two close inside the runner's time to react (their closing speed × the runner's reaction), never from further than his dive reaches; that is where the runner has his one chance to make him miss (his move against the man committing to him); the tackle itself is at their arms. A runner going away from him (the chase), he goes for with the dive when it reaches (GM-45d), at his arms otherwise. | Report |

**As built (Stage 45, 12 games, no practice; Stage 44's code on the same games in brackets)**: speeds faster than any man
can run (from a step applied at once): WR 0.26% of steps (2.3%), CB 0.30% (2.0%), LB 0.18% (1.25%). The top speed a
play: WR 9.0 yards a second (9.6), RB 8.5 (8.9), LB 8.6 (8.9), OL 6.9 (6.9). A play lasts 3.5 seconds from the snap
to the whistle (3.1); snaps 130 a game (127.6). Runs 5.7 yards a carry (4.5), 12% for a loss (11%); YAC 9 to 10 a
catch (8.3); points 49 a game for both sides (32.3), touchdowns even between runs and passes. Dives go 1.6 yards past
the arms on average (1.25), the longest 3.9 (2.8). From one 12-game sample to the next the points swing widely (45 to 54
over the runs made in building this).

## Stage 46 — The throw-away earned, the pursuit angle (14 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-13h | **The throw-away is earned**: the passer throws it away only once he is through his reads (every one looked at, nothing there; that can come quickly), and never on the down that would end a drive his side has to keep going (third or fourth down while behind, or in the hurry-up). Short of that, the pressured-and-looking-to-throw outcome is his next read: under duress (GM-13g) a throw with nothing in it moves him on to his next read instead of away; held in the rush, he fights on in it rather than throwing it away; on the move out of the pocket with the drive on the line, he keeps looking. Replaces the throw-away as an outcome of any passing state. | Report (throw-aways) |
| GM-45f | **The pursuit angle, as the bodies move**: the pursuer aims at the soonest point of the runner's way (the way he is going, at his speed of the moment: what the pursuer sees) he can be at by the time the runner is, his own ground reckoned on his sprinter's curve from how he is already moving (GM-45a) rather than a flat-out run from nothing at a fixed share of his top speed. None in time (behind him and no quicker), the angle that loses least. | Report |

**As built (Stage 46, 12 games, no practice; Stage 45 on the same games in brackets)**: throw-aways 0.2% of dropbacks
(12.5%); sacks 9.1% (6.8%); runs 6.2 yards a carry (5.7); YAC 9.4 (9.1); points 44 a game for both sides (49). Tried
and left out (no better on the same games, 50 to 64 points): reckoning where the runner will be on his own curve up to
his top speed, or along the way he is aiming rather than going, and aiming to get only within his reach or his dive.

## Stage 47 — The pressure matchup's four ways, the cut, the dive across him (14 December, evening)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-13i | **Under duress, four ways out, each its own outcomes** (the duress matchup of GM-13g, reworked; its counters unchanged): **tuck and run** (power): really getting away, still a passer on the move with his eyes down the field (GM-13): won, he is clear of the man; nothing in it, he is out of the pocket with the man still after him; turned, the rusher has him. **Move in the pocket** (agility): a step or two (his own shoulders' width each; two won, one otherwise) away from the pressure for the room for his next look, the read he is on coming a beat (his reaction and turn) later: won, the rusher is round him; turned, the rusher has him. **Force it** (speed): the throw to the read he is on, now: won, clean; nothing in it, hurried; turned, off. **Next read** (technique): won, his next read is looked at at once; nothing in it, a beat later; turned, the rusher has him. Through his reads, the throw-away takes the next read's place, only with the drive not on the line (GM-13h); with it on the line, his last look is the man underneath. | Report (duress outcomes) |
| GM-46b | **The cut, as runners cut**: retargeting, a man plants and pushes off toward where he now wants to go, not round in an arc: the speed he has across his new way is stopped by the plant (agility), any going the wrong way along it is braked by the same plant (one push shared), and while he plants he is not driving on; the speed along his new way is then driven up on his sprinter's curve (power). A sharp change of target is a sharp change of direction, paid for in speed. Recalibrated to the same drills: the plant 23 to 34 yards a second each second (about 2 to 3 g; the best three-cone 6.40 s, the slowest 8.9 s). A man at 90% of his top speed turning 90° has his new heading in 0.3 to 0.4 s, 0.8 yards wide of the corner (before: 0.7 to 1.0 s, 2.5 to 3 yards wide). | Auto (GM-40 drills) |
| GM-46c | **The dive by the angle**: a runner running at the tackler (coming on more than across him) is taken at the arms, never dived at (a man diving at a runner coming at him is a man juked); the runner's move against him comes as the two close inside the runner's reaction time (GM-45e). A runner shearing across him (going across more than at him), or going away, he dives at when the dive reaches where the runner will be (GM-45d) and gets him sooner than his feet would: running by his angle he would not get his arms on him in the time the flight takes. From the side this is the longest reach a dive has; from behind, little past his arms. | Report (dives) |
| GM-46d | **The dive is a flight**: he leaves the ground toward where the runner will be at his takeoff speed and is in the air for as long as his hips take to come down; in the air nobody runs into him and he does nothing else. His hands meet the runner the moment the runner is within his layout of him (a tackle at the legs, or in on one already made); down without reaching him, he missed and is on the grass (as GM-31e). Replaces a dive that was a tackle at the moment he left the ground. | Report |

**As built (Stage 47, 12 games twice, no practice)**: throw-aways 0.4 to 0.5% of dropbacks; under duress (12 games):
tuck and run 158 (109 won), force it 121, move in the pocket 107, next read 44; completions 73% (67% under pressure,
77% clean), time to throw 1.8 s; a play 4.1 s snap to whistle; dives about 80 a game, 3.3 yards past the arms on
average, three in four meeting the runner in the air. Runs 7.7 to 9.1 yards a carry and points 75 to 77 a game for
both sides: the run game and scoring are far past the NFL's. The finding behind it: the dive that was a tackle the
moment the tackler left the ground (GM-31e, GM-45d as first built) was stopping runners from up to four yards away,
and was what held runs to 4 to 6 yards a carry; flown as a flight, the arms-length tackles and the blocks around them
are not enough on their own. The balance of the tackle against the runner is the next thing to look at.

## Stage 48 — Feeling the pressure is a check against the situation; missed tackles (14 December, night)

| ID | Requirement | Check |
| --- | --- | --- |
| MX-30 | **Two kinds of check**: a man against a man, and a man against a situation (a prop). A prop is the thing the check is about as it stands relative to him (the pocket with a man in it, a route against what is round it; a ball moves like a player, a goal does not); its number in all four traits is set by that relative position, and nothing the man decides changes the prop. | — |
| GM-13j | **Feeling the pressure** (replaces GM-13i's matchup against the rusher): when the passer sees a rusher coming at him, or a block is pushed into him, it is a check of the passer against the situation. The situation's number is the share of his reaction time the pressure leaves him: how soon it is on him (its distance short of his reach and body, at its closing speed) against how quickly he reacts. His calls: **tuck it** (power): out of the pocket a little way, still a passer, his next look on the move a beat later (two beats if nothing in it); **away from it** (agility): a step (his own shoulders' width) away from the pressure, the read he is on coming after it; **spooked** (speed): the throw to the read he is on, whatever is there (won clean, nothing in it hurried, turned off); **stay in it** (technique): he keeps reading (won on time, nothing in it a beat later). Turned, any call but the throw was the wrong one: the read he was on is gone. Through his reads, the throw-away takes "stay in it"'s place only with the drive not on the line (GM-13h); with it on the line his last look is the man underneath. Nothing he decides does anything to the rusher. | Report |
| GM-46d (revised) | **The dive in the air is still a body**: run into in the air (a blocker, anyone), the dive is over and he is in that; team-mates keep working round each other as everywhere (GM-30). Withdraws the "nobody runs into a man in the air" of Stage 47. | Report |
| GS-12 | **Missed tackles**: a defender who had his go at the carrier (made to miss by a cut, spin, stiff arm, hurdle or sprint, or a dive that missed) who got away from him and was brought down by another man further on (yards gained after the miss). A man who missed him more than once on a play counts once. Counted on the play (`mt`) and in each defender's line (`mt`). | Report |

## Stage 49 — The line as a wrestle, the pocket felt read by read, the dive that lands, the cut that costs (14–15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GS-12 (revised) | **Every miss counts**: each go at the carrier he got away from counts, the same man twice on a play counts twice. A dive that came down on a runner already held by another is not a man got away from (a dive too late). | Report |
| GM-13k | **The pocket felt, read by read** (when GM-13j's check comes): a rusher in the pocket is one inside his own arm's length of the passer as a tackler going the way he is going (his reach with his momentum), blocked or free. While one is there the passer has one check against it, then a read (or on the move, a look), then another check, and so on, till he throws, is down, or is over the line running. | Report |
| GM-46e | **The dive that lands**: he aims at the soonest point of the flight where his hands meet the runner as he reads him (on the way he is going, on his sprinter's curve up to his top speed: a back just through the line is still getting going). His hands on him in the air, from the side or behind, it is a sure tackle (GM-10c): the runner's momentum gone but what his power over the diver's keeps. In the air he is no man to block: a blocker meeting him is a bump (the bodies, GM-30), not a block. | Report |
| GM-46f | **The cut and the spin cost what they cost**: a cut (made to miss as the two close, or out of a tackle by technique) is his feet: planted and away to the spot beside the man, out of his reach, at what his plant (agility) leaves of his speed, his power getting it back (GM-46b), till he is level with the man he beat; no sidestep taken for free. A spin out of a tackle is a whole turn on his feet: it costs him all his way, and his power has to get it back. | Report |
| GM-15b | **The backer reads the back's gap**: he fits the gap the back is going for (his eyes and feet: the lane he has picked, the hole he has committed to), not only where the back's line meets the line of scrimmage. | Report |
| GM-47 | **A block is a wrestle, as packing is**: every roll of a run block or a pass rush is the shoot (four ways against four). From the hand fight (the base) a play that lands takes the upper hand (the first rung: a grip, leverage); the man with it landing again goes a rung higher (the second: driving him, walking him back; the higher stakes for the other); once more finishes it (the third: the pancake for a run blocker, the shed for the man he is on; for a pass rush, the rusher past him or the rusher stoned). The man under it has two ways out every roll: an escape, back to the hand fight, or a counter, turning it so the upper hand is his on the first rung. The pancake comes only at the top of it. The ground each roll gives (GM-45c) is as before. | Report |
| GS-13 | **The run data is read off real games**: the league's own fields (the two teams, the price between them, the strengths the game is played at), as the games the player watches are played. | Report |

**As built (Stage 49, 24 real games: the league's pairs at the league's prices)**: 17.8 designed runs a side a game,
6.5 yards a carry (median 3), 18% for a loss, 18% of 10 yards or more; 68% of the run yards from runs of 10 or more.
Yards before first contact 4.2, after 1.4. Pancakes 320 in 852 runs (1,108 in 1,218 before the wrestle). Dives: 479,
133 of them coming down on nothing. Missed tackles 0.28 a run.

## Stage 50 — Range, momentum and intent at the line; the dive he is sure of; backers off the snap (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-47 (revised) | **The wrestle at the line, by range, momentum and intent**: a block starts only where the blocker's arms, with his momentum, reach the man (his reach as a tackler going his way); a defender does not want to be blocked. Every roll is the shoot: a play that lands takes the upper hand (a grip, leverage); landing again with it staggers the other (driven back as far as the roll's ground takes him), and so on while it lasts. **An escape parts them** (MX-23): the defender is off the block with the momentum the escape gave him, the blocker left to get in his way again (only by reaching him again). **A counter** turns the upper hand to the man who made it; a defender with the upper hand and the ball in his reach (with his momentum) gets his arm on the runner from the block (a tackle off a block: never a sure one). No three equal steps to a finish: replaces the pancake and the stone as the third rung of Stage 49. | Report |
| GM-47a | **The pancake is tiredness**: a man staggered keeps his feet against gravity as a shoot against the situation, the prop's number his tiredness (1 − his legs this snap): fresh, he always stays up; the more spent, the more often turned round, and turned round he is flattened (the pancake for a run blocker's man; for a rusher staggered by his blocker, stoned). | Report |
| GM-48a | **The dive he is sure of**: a man leaves his feet only when he is sure of him: from the side (square to the runner's way or behind it; never in front of him, where a runner cuts away from a man in the air, and so never a defensive lineman being run at) with his hands on him before the runner can react, or from behind, where he does not see it coming; and only when it gets him sooner than his feet would. From little speed it is an outstretched fall, not a full reach (his takeoff, GM-45d). His hands on the runner in the air is the tackle: no matchup in it, the runner falling forward as his speed carries him. Replaces GM-46e's sure tackle on contact. | Report |
| GM-10c (note) | **A sure tackle is not unbreakable**: it is the better outcomes for the tackler (the runner's momentum gone but what his power over the tackler's keeps, an escape stalling him), still the shoot. | — |
| GM-15c | **The backer reads run off the snap**: a linebacker reads the play on his reaction from the snap (the line's run steps, the back's first steps), not after the handoff, and flows downhill to the back's gap (GM-15b); a safety waits to see it handed off, and a play-action fake still holds the backers. Before this the backers shuffled for about a second and a half (the handoff plus a reaction scaled by distance) and came downhill after the back was already at the line. | Report |
| MX-30 (note) | **A prop may carry momentum and position**: a man looked at as a prop gives the check his motion and where he is (how soon he is on him, how hard he is coming), never his ratings. | — |

**As built (Stage 50, 24 real games)**: 18.4 designed runs a side a game, 4.3 yards a carry (median 2), 11% for a loss,
8% of 10 to 19 yards, 4% of 20 or more; yards before first contact 2.1, after 2.0; first contact at 2.0 s. The backers
meet the runs at the line now (the outside backers' first contact 0.5 to 0.9 yards, the middle one's 1.8). Pancakes 83 in
885 runs (540 with "tired" taken as any legs spent); dives 187, 17 coming down on nothing. Missed tackles 0.2 a run.
Points 53.6 a game for both sides: the passing game is the next look.

## Stage 51 — The ball's side: open, the catch point, pursuit and run support (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-49a | **Where the ball is, for a defender**: the carrier; a throw in the air, where it comes down; else the passer. | — |
| GM-49b | **No block in the back**: a blocker can start a block only from in the defender's way (on the ball's side of him and across his line to it, within the two bodies and the blocker's reach); run into from anywhere else, it is a collision (GM-34), not a block. ~~A defender on a run block, a climb or a stalk whose blocker is no longer in his way to the ball (the ball gone the other way, the man behind him) is off it the way he wants to go: a blocker cannot hold him there.~~ (Stage 77: judged after an escape, from the blocker's place in the block) | Report |
| GM-49c | **Everyone goes for the ball in the air**: every defender not in a block who sees it out (his reaction, or the break his eyes give him) goes for where it comes down: to the spot if he can get a hand there before it does (his ground from how he is moving, his reach and leap, in the time left after he sees it), else on to where the catch will be, to tackle him. Replaces the coverage-only break with its two spare yards. At the catch he is there or he is not (the flight was his time to get there): replaces GM-14's closing duel. **Open** (the passer's read of it, GM-31) is the same reckoning: nobody who could get a hand to the spot before the ball, with his reach and leap, once he sees it out. | Auto (GM-14), Report |
| GM-49d | **Set under it, or arriving with it**: when each defender got within reach of where it comes down is kept. At the catch point a cover who wins the ball matchup having been set under it a reaction or more before it came has the ball in his hands (the pick); arriving with it, his win is a hand to it, and the receiver's stronger hands may still take it off him (GM-32), else it is knocked away. Replaces the second pick shoot on a win. | Report |
| GM-49e | **A back in run support keeps his leverage**: a corner or safety coming to a runner (a run, or a catch) comes on the side he is on: outside him, he turns him in to the help; inside him, he comes inside out; never across his face. | Report |

**As built (Stage 51, 24 real games)**: per team a game 41.5 dropbacks, 33.2 attempts, 8.2 sacks (19.8% of dropbacks,
none of them scrambles), 271 pass yards, 1.8 TD passes, 2.0 interceptions (6.1% of attempts; 7.6% under pressure);
completions 72.5% (75.3% clean, 59.7% under pressure); time to throw 1.9 s; air yards 6.4 an attempt, YAC 6.2 a catch
(8.7 before). At the catch point the nearest defender is within a yard on 29% of throws (51% caught, 13% picked), past
five yards on 17% (98% caught). Runs 3.8 yards a carry. Points 49.5 a game for both sides. (An earlier report of one
interception in 24 games was a counting error in the report script: plays the defence intercepted were left out.)

## Stage 52 — A back's hands, the contested ball, the passer on the move (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GS-14 (note) | **Every action its own PAST**: a player carries a set of power, agility, speed and technique for each kind of thing he does (carrying, chasing, tackling, blocking, passing, catching, defending, running, reading, kicking), and each matchup takes the set for what he is doing in it. A receiver throws with his passing numbers (low); a back catches with his catching numbers (below a receiver's), and covers with his defending ones. | — |
| GM-50a | **A defender's catch is his catching**: when a defender has the ball to catch (a pick), his side of it is his catching, not his covering. | Report |
| GM-50b | **The contested ball is the receiver's to lose**: when the cover and the receiver both go up for it, the cover's win is a hand to it, knocked away (a pass defensed), unless the receiver's hands still take it off him (GM-32); never a pick. A pick comes where the receiver does not contest it: the cover jumped the route (set under it a reaction or more before it came, and in front of the receiver on its way in), or a ball over or under thrown that comes to him (GM-27); then it is his catch, with his own hands. Replaces GM-49d's pick on any set cover's win. | Report |
| GM-13k (revised) | **Where the pocket is felt**: a rusher is in the pocket when he is inside where a tackler going the way he is going commits to the passer: his arms with his momentum, or the two of them closing inside the passer's reaction (GM-45e). Before, only the arms (the same reach as the sack), so the passer almost never felt it before he was hit. | Report |
| GM-13l | **The passer on the move is a runner**: out of the pocket, he takes the lane up the field with the fewest free men in it (as a carrier reads his lanes, GM-9b), or, none of those open, back and out the side of the pocket to find one; at his own pace, his eyes still down the field (his looks slower the faster he goes). | Report |

**As built (Stage 52, 24 real games)**: per team a game 44.5 dropbacks, 33.9 attempts, 7.2 sacks (16.2% of dropbacks),
3.4 scrambles (7.6%, but −2.6 yards each: mostly caught behind the line), 292 pass yards, 2.2 TD passes, 1.3
interceptions (3.8% of attempts, from 6.1%); completions 73% (76.5% clean, 61% under pressure); pressure checks 303 in
24 games (34 before), the passer tucking it most (58 won); at the catch point with a defender within a yard, 51% caught,
25% knocked away, 6% picked. Runs 4.4 yards a carry. Points 52.2 a game for both sides.

## Stage 53 — The deep middle stays deepest, zones on their own side, the passer's drop and set drawn (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-51a | **The deepest of the deep**: a deep zone defender (a half, a third, the middle) stays over the deepest man in his area by as far as that man runs while a ball thrown over him now is in the air and the defender sees it out (the man's speed going away, times his own reaction plus the throw's flight to that man), plus his reach: nothing goes over his head. Replaces a set cushion over the receiver plus 0.8 s of his speed. | Report |
| GM-51b | **Each man covers his own side**: two defenders of the same position whose zones (or men) are across the field from where they lined up trade them (a call's left and right are the field's). Before, a corner lined up wide on one side could be given the deep third or the flat on the other, running across the field to it at the snap: the deep ball down his side went uncovered. | Report |
| GM-13l (revised) | **A lane is a gap he fits through**: the passer on the move turns runner only with nobody in his way (a body of his own side or a block in it within the two of them's width, a free defender within three yards), and his lanes are scored against every body there, his own and the blocks included. | Report |
| AN-QB1 | **The passer drawn as a passer**: set in the pocket, side on to the target with the feet staggered (the front foot at the target), the ball up by the ear in both hands, the elbows up, ready to throw; the drop a run back turned side on, the front (left, for a right-hander) shoulder at the line, the ball still up by the ear; the throw from there, with no drop of the ball to the chest first: the stride and the arm back, the release, the follow through with the back foot coming through light (not kicked up behind him). | Visual (tools/grid-seq.mjs) |

**As built (Stage 53, 24 real games)**: per team a game 41.3 dropbacks, 32.8 attempts, 7.0 sacks (17.1%), 1.5 scrambles,
209 pass yards, 1.1 TD passes, 1.2 interceptions (3.7%); completions 67.9% (71.8% clean, 55.4% under pressure); the go
route 46% complete for 14.7 yards a target (61% and 20.4 before); 35.8 points a game for both sides. Tried and left out:
a hitch up into the pocket as the first read comes, never drifting back (sacks went to 27% of dropbacks: the edge rush
bends to the passer's depth and the line does not form a cup, so stepping up met it). Designed quarterback runs: none
in the playbook (a run design's carrier is the back, a receiver or the fullback; no quarterback).

## Stage 54 — The passer's whole game: drops to the first read, the boot and the sprint out, his own runs, the screen let go (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-33a (revised) | **The drop by its steps**: under centre a three-step drop sets him three to five yards back, a five-step five to seven, a seven-step seven to nine; from the gun one step to six, three to seven and a half, five to nine. | Report |
| GM-33c | **The plant is the first read**: the drop's last step is the plant, and read one is made on the way back and ready by it (the steps are the first route's timing): his reads start from the moment he plants, not from a clock of their own. Not on a screen or a heave. | Report |
| GK-39 | **The launch point moved**: a boot (the run faked one way, the passer out the other) or a sprint out (to the strong side) sets him out past the end, reading on the move as he goes: the pocket the offence designs to give him a free look away from the pressure it expects. New concept: the sprint out (corner, curl, flat). | Report |
| GK-38 | **The passer's own runs**: the sneak (a yard or less, under centre, every staff has it, any passer: straight over the centre behind a wedge, each lineman driving the man nearest him and the spare ones doubling), the quarterback draw and the quarterback power (from the gun, only for a passer whose legs make him a runner or mobile; a passer's legs are a runner's, mobile or a pocket passer's, kept in the save). On his own run he runs for the yards he needs: no slide short of them. | Rule (book, legs) / Report |
| GM-13l (revised) | **A lane is a race to the line**: on the move he turns runner only where there is a lane up to the line of scrimmage: no body of his own side in it, out of the reach of a man in a block (his arms are free), and no free man who can be at any yard of it by the time he is, each on his own sprinter's curve (GM-45a). Met past the line, he has his yards. | Report |
| GK-45 | **The screen let go**: once the back is out at his spot, a rusher let through who is about to be on the passer (inside his reaction) gets the ball thrown over him at once; the screen's linemen stay within a yard of the line until the ball is out, then climb to block for the catch. | Report |

**Already the NFL's rule**: a sack's yards count against the team's passing, not its rushing; a scramble (he has tucked
it and gone) is a run.

**As built (Stage 54, 24 real games)**: per team a game 44.5 dropbacks, 40.1 attempts, 4.3 sacks (9.7% of dropbacks,
from 17.1%), 208 pass yards, 1.0 TD passes, 1.6 interceptions; completions 69.2% (70.7% clean, 54.2% under pressure);
the screen 96% complete, 7.3 yards a target; scrambles 0.1 a game (a lane to the line is rare: most broken plays end
in a throw). In a short check (6 games, the teams with running passers) the sprint out 42 calls at 4.8 yards a pass
play, the boot 11 at about nothing, the draw and the power a handful. The sneak in a drill (60 snaps a front, third and
one): 63% converted against the generic front, 98% against the bear, 52% against the 4-3 over; a lineman timing the
count beats the wedge and stops it behind the line. **Open**: the staff hardly ever calls it in a game (once in 48
team-games): its worth for a play nobody has run yet comes from the run family's record at the down, and the short
inside runs' record there is poor; the boot still loses its yards (its two reads are the drag and the back's flat,
short and behind the line).

## Stage 55 — Who is after the passer when he gets out, his lanes, and one offence report (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-13m | **Coverage keeps its job until it sees him go**: when the passer is out of the pocket (or has tucked it), each man in coverage (man or zone; not the spy, not a rusher) gets one check against the situation, the passer as a prop: its number how far out of the man's look the passer is (a zone man faces the passer, a man-to-man one faces his receiver, back to the passer). Seen: he comes off his man or zone for the passer after his reaction. Nothing in it: he stays with his job until the passer is over the line, then comes after his reaction. Turned round: the same, a full recovery late. Only the rush (blocked or not), the spy and the men who have seen him are after him; the rest stay on their men and zones, so four rushing leaves seven on coverage and an all-out blitz leaves three. | Report |
| GM-13l (revised) | **His lanes are a race to the line**: straight up from where he stands or on the angle to a gap either side; no body of his own side in it and out of the reach of a man in a block; no man after him (GM-13m) who can be at any yard of it, his own spot included, by the time he is. A rusher in a block, or one on the ground or turned round, counts from when he can be going again. The race is run as it will be: him with the ball (his carrying PAST's speed), them chasing (their chasing PAST's). | Report |
| GM-13n | **A lane or a throw**: with a lane in front of him he throws only to a man open past the line; otherwise he takes the lane, flat out through it to the line and over it. | Report |
| GM-13o | **The slide**: a passer on the run goes down when the man about to hit him will be on him within his reaction (was: within two). On his own designed run he runs for the yards he needs first (GK-38). | Report |
| GO-1 | **One offence report, the same every time** (tools/grid-offense.mjs, real full games in parallel): 1 overview, 2 passing (clean, pressured, on the move, air-yard bands), 3 against each coverage and rush count, 4 the deep ball and the go route by coverage (open at the catch, over the top at the throw), 5 routes, 6 receivers and the catch point, 7 the pocket, 8 the passer on the move (out of the pocket, coverage's eyes, scrambles, his own runs), 9 concepts, 10 the run game, 11 short yardage. | Tool |

**As built (Stage 55, 24 real games, tools/grid-offense.mjs)**: a team a game 22.7 points, 273 yards, 44.2 dropbacks,
39.0 attempts at 70.4% and 6.2 yards, 1.65 TD passes, 1.25 interceptions, 4.5 sacks (10.3%); 0.65 scrambles at 1.5
yards (from 0.1 at −1.8; 68% gain ground). The passer gets out of the pocket about 17 times a game (his two reads
covered 13, escaped a rush 8): 72% of those are thrown, at under a yard a throw (a dump-off behind the line), 21%
sacked. The go route: 60% caught, 12.4 yards a target, open at the catch 20% (the rest won in the contest), over the
top only against cover 0. **Open**: scrambles stop short (a slide or a tackle a yard or two past the line, the
coverage converging once he is over it); on the move the throw is the nearest man open, mostly the back behind the
line; the boot still makes nothing.

## Stage 56 — The pass set as a cup: the ends around, the middle held, the plant that stops (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-12h | **The edge**: a rusher lined up outside the tackle on his side is an edge rusher. He rushes round the outside of the man set against him (outside where that blocker lined up, by their two bodies) to the passer's depth, then in. | Report |
| GM-12i | **A won pass set** (the matchup's four outcomes, no numbers changed): against an edge rusher the blocker runs him on round the arc, wide and on past the passer's depth; against an inside rusher he holds him and gives back no ground (the middle is not collapsed). A tackle on an edge rusher rides him as deep as the passer. | Report |
| GM-12j | **An escape leaves the rusher in front of his blocker** (revised the same day): nobody wins it and nobody is parted; a bit of ground goes to the better man in the move (GM-12k). Once all of the rusher is beside the blocker's reach by those bits he is free, the blocker not turned round, only to take up his angle again. Only the rusher's counter (his win) gets him through the blocker. Replaces, in pass protection, the escape that parted every block (MX-23). | Report |
| GM-12k | **An escape's bit of ground, by the stat**: the man better in the move's stat gets the other half of a won step only (GM-3a: his number in it against the other's, no guaranteed half). The rusher's bit goes to the side of his blocker, left or right the way he works (an edge rusher round the outside), never through him: the blocker keeps his ground and must take up the angle he gave. The blocker's bit is the pass set's aim (GM-12i): an edge run on round, an inside man held back off the pocket. | Report |
| GM-13p | **The pocket**: set, the passer never gives ground back from his depth. Pressure round the edge (level with him, or no further up the field than the rusher's reach) moves him up into the cup away from it; pressure in front moves him along the pocket away from it. | Report |
| GM-33d | **The plant stops him**: the drop's last step pulls him up at his depth (no faster than he can stop in what is left), and he is set only when planted, not while still going back. | Report (pocket by drop) |

**As built (Stage 56, 24 real games)**: the drops land on their depths: gun 1-step −6.2 (aim −6.0), 3-step −7.7
(−7.5), 5-step −9.2 (−9.0); under centre 3-step −5.2 (−5.0), 5-step −7.2 (−7.0), 7-step −9.1 (−9.0); the passer
throws from where he set (before: a yard deeper on every drop, the plant overrun and a drift back). Sacks 1.7 a team a
game (3.7% of dropbacks, from 10.3%), pressure on 7.9% of dropbacks; the sacks now come from the edges and the
blitzes, the middle rarely. Scrambles 2.6 a game at 2.7 yards (78% gain ground). **Open**: pressure is now low; the
ball is out in 1.85 s on average, before a rusher has rolled enough wins to get through, so how often the rush gets
home is tied to the passer's reads and how long he holds it.

**Stage 56b (the escape's bit, 24 real games)**: about 0.17 yards an escape on average (inside the blockers are the
better man more often, off the edge the rushers). Sacks 1.4 a team a game (2.8% of dropbacks), pressure on 6.6%: not
the opposite direction; the rush still rarely gets home before the ball is out (1.9 s on average, four or five rolls of
the matchup).

## Stage 57 — The caller learns inside the game (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GK-42b | **A call that fails is seen to fail**: every snap of a play today counts in its worth on every down and against whatever the defence called (the call itself, called and seen to work or not), double as GK-40's today, beside the practice reps and today's snaps against this family at this down and distance (GK-42). The defence's cover the same way. A play stuffed or sacked on first down is worth less on second. | Report (tools/grid-season-calls.mjs) |

**As built (Stage 57, a season as the browser plays it: camp, preseason, each week's practice; 3 weeks, 36 games)**:
after a sack on a five- or seven-step drop the next call in the drive was one again 3 times in 30 (10%; before, 9 in 28,
32%); a play that failed (no gain or a sack) was called again later in the same drive 16% of the time (before 20%).
Five- and seven-step drops 14% of snaps (before 16%). Sacks 131 in 36 games (before 99 in the same season and seeds).

## Stage 58 — The back as a receiver (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GT-7b | **A back's hands at best a defensive back's**: the catching trade's weight for a back the same as a defensive back's. | Rule |
| GT-7c | **The back's check-down sits over the line**: up the middle he sits past the line of scrimmage, between the line's bodies and the backers behind them, the ball dropped over the line's heads; out wide is the flat. Its depths are from the line, not from where he lines up. | Report |
| GM-31b | **Open counts the men in blocks**: a man in a block still has his arms; a catch in among the line's bodies, in his reach, is not open. | Report |
| GT-7d | **The man underneath only if he is open**: under pressure through his reads with no throw-away, the passer throws to the man underneath only if he is open; covered, to the next man open; nobody, he holds it. | Report |

**As built (Stage 58, 24 real games)**: the check-down 349 targets at 52% caught, 2.95 yards a target, 1.8 air yards
(before: 77% caught, 0.23 yards a target, −3.4 air, thrown behind the line), intercepted 9.2% (before 3.4%), the picks
and breakups by the backers and the strong safety sitting over him. Backs 30% of targets (unchanged). **Open**: the
check-down is judged open by who can reach the spot before the ball, and the backers over him still get to it: 9% picked
is far too many.

## Stage 59 — The end of the reads is the next phase (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-13q | **Through his reads, not done**: at the end of his reads the passer checks the pocket as it stands (the duress check's table and prop: how soon the nearest rusher is on him against how quickly he reacts; nobody near, nothing in it): power, he tucks it and goes; agility, out of the pocket on the move, still a passer; speed or technique, he stays and goes back to his first read and through them again (speed at once, technique a beat on); turned round on him, the call costs a beat. Nothing is forced to the last read. | Report |
| GM-13r | **The scramble drill**: every receiver done with his route has a second one built in, a new read: off a deep route (its last point ten yards or more down the field) he comes back down his stem toward the passer, outside; off a shorter one he crosses the field at his depth, the way the passer is moving (the far side with the passer set). | Report |

**As built (Stage 59, 24 real games)**: time to throw 2.10 s (from 1.99), pressure on 9.2% of dropbacks, sacks 5.0%
(2.8 a team a game), scrambles 1.5 a game at 4.7 yards (86% gain ground, 18% for 10 or more). The backs' share of
targets 24% (from 30%). Before the check on the pocket was in, the passer going round his reads again with no way out
of the pocket was sacked on 17% of dropbacks.

## Stage 60 — Thrown where he can get to (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-13s | **On time only where he can still get**: GM-13b's on-time throw (to where the route should be when the ball gets there) goes there only if the receiver can still get to that spot in the ball's air (his ground on his sprinter's curve, his reach, body and leap); further behind his route than that (held up, bumped off it) the passer throws to where he really will be. And a receiver that far behind his route is not open on it: the timing is gone, the passer reads on. | Report (tools/grid-routes.mjs) |

**Found (16 games, before)**: of on-target throws, the receiver was nowhere near the ball when it came on 56% of posts,
42% of goes and 29% of digs; almost all of them were the on-time throw to a receiver bumped off his route at three
yards and stood there (behind his route by a median 10.8 yards on the post, 14.6 on the go, 9.7 on the dig), the
passer's read of him not catching it, so the ball went eleven yards past him. **As built**: on-target throws caught,
post 37% to 74%, go 49% to 70%, dig 66% to 74%; in the full report (24 games) the post 65% caught (from 48%), the dig
60% (from 43%), the go 61% (from 54%). Off-target throws are 15% of throws (a quarter hurried by a rusher, the rest the
cover reading the placement), off by a median 0.4 yards, caught a quarter of the time. **Open**: runs fell to 8.3 a team
a game (87% of plays passes): the caller rates the passes still higher now.

## Stage 61 — Receivers never stand on a moving route (15 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GM-30b | **Round the man in his way**: a receiver on his route (or in the scramble drill) steers round any defender in his path as he would a team-mate, and gets back on his route; he does not stand behind him. | Report |
| GM-30c | **A bump knocks him off his line, never stops him**: turned round in a bump, a receiver on his route is knocked off his line (the other man's shoulders' width) and slowed, and keeps going. | Report |
| GM-40b | **A route that runs on keeps running**: the go, the seam, the post, the corner, the slant, the crosser and the drag keep going the way their last leg goes, as far as the field goes (they stopped four yards past their last point and stood); a route that does not run on sits at its end. The passer's lead runs them the same way. | Report |
| GM-13r (revised) | **Done with his route** is at its end, and a route that runs on is never done (into the scramble drill only from a route that sits): the go no longer turned back at six yards when the passer went round his reads again. | Report |

**Found (8 games, before)**: receivers on routes that move stood still (under half a yard in half a second before the
throw) 41% of the time: stopped behind a defender in their path (they steered round the rush only), knocked off their
feet by a lost bump, sent back into the scramble drill off a go at six yards, or stopped four yards past the end of a
route that runs on. **As built**: 9% (most of them the flat and the dig sitting at their ends). **Open**: with the
receivers running, the coverage cannot stay with them: 42 points a team a game, 9.2 yards an attempt, the go caught 74%
at 22.6 yards a target (the nearest defender in front of the receiver at the catch 61% of the time), the slant caught at
12 yards on average; runs 7.5 a team a game.

## Stage 62 — Man and press coverage, the contest even, the deep man over the deepest (16 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GK-25b | **The man calls carry their technique**: cover 0 and cover 1 press (on the receiver at the line, a yard off him, inside him); 2 man presses and trails on his hip underneath with two deep over the top; cover 1 robber plays off with a cushion. A family's man call presses when it brings the house or loads the box, off otherwise. | Rule |
| GK-25c | **The press at the line**: the pressing man gets his hands on the receiver only inside five yards of the line; the receiver is trying to get off it and into his route, a matchup (his running against the cover's defending, his release against the jam): won by the receiver, clean off it, the cover turned and a step behind (his stumble); nothing in it, both slowed and still together; held, the receiver slowed; turned round, he is knocked off his line (the cover's shoulders' width) and slowed, and gets back onto his route. Never stood there; past five yards, or the ball thrown, it is over. A pressed man's release is the press. | Report |
| GM-14c | **Man coverage on his own legs**: the man cover runs with his man by his own speed and turn, seeing him a reaction late (where the man was then and how he was going), with the technique's leverage (press: on him and inside; trail: his hip underneath; off: his cushion over him till the man eats it). Beaten at a break or by a pump, he stumbles (his legs lose the ground meanwhile); reading the route, he sits on it ahead of him. Open is physical: nobody, his cover included, can get a hand to where the ball would meet him (his cover running with him needs no beat to go for it), the meeting point worked out as the throw works it out. | Report |
| GM-14b | **The contest even between them**: the cover's win is his (knocked away; a pick only on a route he jumped); held, both have it and the hands decide; nothing in it, the receiver's catch with the cover on him; turned round, the receiver's clean. (Before, the receiver's stronger hands took it off the cover even when the cover won.) | Report |
| GM-24b | **The deepest of the deep never goes to a spot**: his area is his width of the field at every depth, and he stays deeper than the deepest man in it by his cushion, from where he lined up. | Report |

**As built (Stage 62, 24 real games)**: thrown into a defender within a yard, 35% caught (from 58% at Stage 59),
the pass breakups 543 (19% of attempts). Press at the line: 160 press rolls in 40 runs of four verticals against
cover 1, all at the line (receivers half a yard past it at most). **Open**: the offence still runs away with it: 46
points a team a game, 9.3 yards an attempt, a third of the throws to a man with three yards or more on everyone; sacks
1.9% and time to throw 2.0 s; runs 9 a team a game.

## Stage 63 — Zone areas that cover the field, deep to short; the run's blocks inside out, the counter step, trusting the pull (16 December)

Measured first with the play sim's engine call (`tools/grid-cover.mjs`: every receiver's nearest defender before the
ball is out, concept by coverage; `tools/grid-runs.mjs`: who stops each run short, blocked or never blocked), then
changed, then measured again.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-24c | **The zones split the field between them**: the deep men share the width (two a half each, three a third, four a quarter, one the whole of it), and so do the underneath men (each from halfway to the man inside him to halfway to the man outside him, the outside men to the sideline, everything under the deep help). Before, an underneath man's area was a circle seven yards round his spot, so the flat and the outside curl in cover 3 and cover 4 belonged to nobody, and in a four-deep shell every deep man had half the field and two of them sat on the same man. | Report, cover tool |
| GM-24c | **Deep to short**: an underneath man takes the deepest man in his area, not the nearest; one a deep man already has a hat on (or a man cover has) he leaves, and takes the next. He sinks to his area's depth as the passer drops and keeps it, over a route at that depth or past it, never coming up under a route in front of him till the ball goes. He still carries a vertical up to the deep help (GM-24). | Report, cover tool |
| GM-14c | **2 man's trail**: the trail man presses till the receiver is level with him, then trails his hip. Before, his spot was half a yard behind the receiver from the snap, so he ran back towards the line into him and had to turn round (eight yards behind at 2.5 s on four verticals). | Play sim |
| GK-17b | **The run's assignments inside out**: a designed play's blockers take their men from the ball outward, so a down block on the man inside leaves the next man out his own or the backer; the man the double is on is the double's (nobody else reaches or downs him). Before, they went in slot order, so the tight end took the tackle's man and two linemen were left with nobody, or a tackle reached across his guard to the doubled man and left his end free. | Runs tool |
| GM-9l | **The counter step is one step**: one step the other way and planted (GM-33d's stop), not a run that way: before, the back reached five yards a second the wrong way and was still stopping when the ball came. | Play sim |
| GM-9k | **The runner trusts the pull**: behind the line, weighing the play's own lane, a man a puller (or the fullback) is on his way to kick out or lead on, and who is nearer that blocker than the runner, counts as the blocker's: the hole's wall to come, not a plug. Before, the end about to be kicked out looked like a man in the hole and the back on a counter went back to the side he had stepped to, into the unblocked end. (Trusting every block coming, not only the pullers', was tried and made the dive and the inside zone worse: the back ran at men their blockers had not reached yet; taken out.) | Runs tool |

**As built (Stage 63, 24 real games)**: 33.3 points a team a game (46.1 at Stage 62), 7.6 yards an attempt (9.3),
67.5% completions, sacks 2.2% (1.9%), time to throw about 2.1 s. The go route 60% caught (76%), the post 62% (66%), the
seam 49% (61%). Runs 12 a team a game, 4.1 a carry, the middle carry 2 (1), losses 17% (22%). In the play sim, 100 runs a
concept against cover 3, 1, 2 and 4 from the 4-3: the inside zone's losses 47% → 9%, the counter's 70% → 10%, the dive's
25% → 12%, the power's 18% → 8%; the outside zone still loses on 21%, mostly an outside backer nobody blocks (seven in
the box against six blockers). **Open**: by the cover tool's before-the-throw measure cover 3 and cover 4 still leave
about two receivers in three with three yards on everybody, now the flats and hitches under the sinking zones (by
design: soft zones give those) where before it was the curls, digs and corners; the pass is still 82% of the calls.

## Stage 64 — The call fits the situation: the kind of play first, then what beats the defence (16 December)

The owner's direction: most teams run on first down, more so on either goal line; pick the play that beats the
expected defence *within the type of play you would want to call*; with nothing there, play action, and if that is
working, more of it; a deep drop into a defence expecting the run is a bad call; one play over expectation is one play.
Measured first (`tools/grid-callsit.mjs`, 24 real games): 1st and 10 was 17% runs, 6% play action; inside the 5, 41%
runs; the defence stacked the box on 1% of first downs (it could not: GK-5's box needed six or fewer to go, and the
nickel it sends against three wide has no box call). The whole book stays in play: no smaller sheet.

| ID | Requirement | Check |
| --- | --- | --- |
| GK-46 | **The kind of play the situation wants, in order** (both staffs read it the same way; a coordinator's rule of thumb, not a chance): either goal line (inside the 5, or backed up inside the 10): run, play action, quick; 1st and 10 or less: run, play action, quick (1st and long: quick, run, play action, screen); 2nd and 1–3: run, play action, quick; 2nd and 4–7: run, quick, play action; 2nd and 8+: quick, deep, screen, draw; 3rd/4th and 1–2: run, quick; 3–6: quick, deep, screen; 7+: deep, quick, screen, draw. GK-44's clock and room rules still take out what cannot be called (behind late the clock has to stop, and so on). | Report (calls tool) |
| GK-46a | **Called: the first kind that is neither beaten nor failing.** Beaten: every allowed play of the kind is beaten (the call table's word) by the family the defence is likeliest to call. Failing: its snaps today at this down and distance are under what a play is expected to give by more than one standard error of this offence's snaps today (one bad play is one play; a run of them is a trend). All of them beaten or failing: the one doing best today. Within the kind, the plays are weighed against the defence expected as before (GK-42) and one of the best four called (GK-43). | Report |
| GK-46b | **Protection fits the pressure expected**: with the box or the blitz the likeliest call, a plain drop-back is three steps at most; play action and the screen are the other ways to throw into it. | Report |
| GK-46c | **The defence reads the same order**: it expects the first kind the situation wants (that is what the offence calls unless something stops it), and what the offence has really called on film and today moves it from there. On a running down (1st and 2nd, 10 or less) the box is a call it can make at any distance, and against three wide its base defence is one of the packages it can answer with (the box is there if the run is what it expects). Amends GK-5 (box only at six or less) and GK-27/GK-32 (nickel against three wide). | Auto · Report |
| GK-42c | **A snap today is one snap**: today's snaps count once in a call's worth, not twice (GK-42b). | Auto |

**As built (Stage 64, 24 real games)**: 1st and 10: runs 40% (17%), play action 11% (6%); 2nd and 1–3: runs 75%;
3rd/4th and 1–2: 82%; inside the 5: runs 68% and play action 20%; backed up: runs 65%; the first snap of the game: runs
65%; 2nd and 8+: screens 10% (2%). The defence stacks the box on 22% of first downs (1%) and on 52% of opening snaps.
Every team still calls about 22 concepts a game. Offence report: 24.6 points a team a game (33.3), 18.5 runs (12.3),
passing 70% of plays (82%), 6.6 yards an attempt, sacks 2.1%. **Open**: the run itself: 3.8 yards a carry, the middle
carry 1, a loss on 21% (against the box it now sees); with the zone the likeliest call, play action is beaten by the
call table (misdirection loses to zone), so a failing run on 1st and 10 goes to the quick game rather than play action.

## Stage 65 — Both sides send their men on at once; the coordinator crosses plays out (16 December)

The owner's direction: the defence does not hold its men off the field until the offence has picked; as the last play
ends both sides send out the personnel for the next one at the same time (no change is a choice too), each then sees the
other's, the guesses at the other's call are groomed by the men on the field, and the calls are picked as before. The
coordinator crosses a play out for the game once it has been run, whether it did what was expected or not; a big play
he can go back to. A defensive call that gives up a big play is crossed out and never gone back to. It is the play
call that is crossed out (that concept from that personnel and formation), not the concept from other looks. If a book
is not enough to get through a game with plays of every kind left, teams need more plays.

| ID | Requirement | Check |
| --- | --- | --- |
| GK-47 | **The men on at the same time**: the offence sends on the personnel of the play it would call (GK-46); the defence, not seeing it, the package that answers the personnel it expects (the offence's personnel in this kind of situation on film and today, today's counting double, over the men it has on now worth four snaps), the package whose best call is worth most against what that personnel runs here. Then each sees the other's: the offence's guess at the defence is groomed to the families the package on the field can call (a nickel cannot stack the box), the defence's to what the personnel on the field runs (GK-41), and each calls from its own men. No huddle and the hurry-up keep both sides' men on, as before (GK-27). Replaces the defence seeing the offence's personnel before it picks its own. | Report (calls tool) |
| GK-48 | **The coordinator's sheet for the game**: a play called and run is crossed out for the game unless it went for a big play (a run of 10 or more, a pass of 20 or more, as the game sheet counts them, GS-7); a kind whose plays are all crossed out is out for the game and the next kind is called; with every kind out the crossed-out plays come back. The defence crosses out a call that gave up a big play and never goes back to it. | Report (calls tool) |
| GK-34b | **More plays a game**: a team's offensive book is up to 600 plays (from 300), up to 32 from a concept (16), so a game crossing out what it has run keeps untouched plays of every kind: with 300, 17% of first-and-ten calls and 26% inside the 5 had to go to a later kind because the first kind's plays were all crossed out; with 600, 1–4% in every situation. The defence keeps its 300 calls (it crosses out only after a big play). Season 0's practised books regenerated (`tools/book-camp.mjs`). | Auto · Report |

**As built (Stage 65, 24 real games)**: a team runs about 60 plays a game, 56 of them different; 4 calls of a play
already run (a big play gone back to, or every kind out); the defence crosses out about 5 calls a game. Calls from an
untouched play of the first kind the situation allows: 95–100% in every situation. 1st and 10: runs 37%, play action
7%; 2nd and 1–3: runs 78%; 3rd/4th and 1–2: 88%; inside the 5: 79%; the first snap: 79%. The defence guessing the
personnel: against 10 personnel (four wide) its base 4-3 is on 44% of the time, against 21 personnel a nickel 24%.
Offence report: 22.4 points a team a game, 22.6 runs, passing 63% of plays, 3.9 yards a carry (the middle carry 1,
losses 21%). **Open**: the run game, and the defence's personnel guess (one personnel group's prior is what it has on now).

## Stage 66 — The real timeline: the offence's men, the defence matches, the offence settles its call (16 December)

The owner's correction to Stage 65: defences generally match an offence's personnel; what the offence gets is to settle
its call once it sees how the defence matched it. The timeline: the offence sends its men on, the defence matches them,
the offence calls its play, the defence calls its play, both set, the audibles at the line after the reads, the snap.
And the defence's crossing out is for the game, with the same way back as the offence's.

| ID | Requirement | Check |
| --- | --- | --- |
| GK-47 | **The timeline** (replaces Stage 65's GK-47): the offence sends on the personnel of the play it would call (GK-46); the defence sees it and sends the package that answers it (GK-27/GK-32: the package whose best call is worth most against what that personnel runs here); the offence, seeing the package, settles its call from its own men, its guess at the defence groomed to the families that package can call (a nickel cannot stack the box); the defence calls from its package, its guess groomed to what that personnel runs (GK-41); both set; the audibles (GK-7, GK-28). No huddle and the hurry-up keep both sides' men on (GK-27). | Report (calls tool) |
| GK-48 | (clarified) **The defence's crossing out is for the game**: a call that gave up a big play is crossed out for the rest of the game; with every call it could make crossed out, the crossed-out calls come back, as the offence's do. | Auto · Report |

**As built (Stage 66, 24 real games)**: the defence matches the personnel: against four wide a nickel or dime 94% of
the time (base 2%), against 21 personnel its base 93%, against 12 its base or a heavy front 89%; against three wide
(11, 20) the base 58–60% on running downs, nickel otherwise. 1st and 10: runs 47%, play action 9%; 2nd and 1–3: runs
84%; 3rd/4th and 1–2: 82%; inside the 5: 85%; backed up: 67%; the first snap: 75%. Calls from an untouched play of the
first kind the situation allows: 92–100% in every situation; a team runs about 60 plays a game, 55 of them different.
The defence makes about 60 calls a game, 42 of them different, crossing out about 5. Offence report: 23.2 points a team
a game, 20.9 runs, passing 65% of plays, 4.0 yards a carry (the middle carry 1, losses 20%). GK-3/GK-44's red-zone test
now checks the rule itself (every deep call there has room behind the defence) rather than comparing two rates.

## Stage 67 — The end man is somebody's: run blocking assignments by the field, not by the sideline (16 December)

Measured first. The run report (`tools/grid-runrep.mjs`) showed 71% of first contacts made by a man nobody had blocked,
75% of those on the play side and 59% lined up outside the last blocker, and one defender, the left-most man of the line,
first to the runner on 53% of runs for a loss. The engine's own plan kept for each run (`tools/grid-runblock.mjs`, with
`globalThis.RUNPLAN`: who each blocker was given at the snap, and who he engaged first) found why:

- **"Nearest" was measured across the field only**, so a tackle took the backer five yards deep straight over him rather than
  the end a yard and a half outside him on the line (LT on the outside backer, the end free).
- **A lineman could only be given a man within four yards across** (4.5 to reach), so an end set wide (the wide 9, the
  wide 4-2-5) belonged to nobody: the tackle was given nobody and climbed.
- **Nobody had the play side's end** in the designs that do not kick him: power from a one-back set down-blocks the play
  side with no fullback to kick the end.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-9m | **The nearest man is the nearest on the field**: a blocker given "his man" (man, down, reach, the rest of the line in the scheme) takes the man nearest him counting depth, so the man on the line before the backer behind him. | Runblock tool |
| GM-9n | **The end men are somebody's**: the end man on the line on each side is within reach of the outermost blocker on that side (the end in tight, else the tackle) however wide he sets, for a man or a reach block; and ~~the play side's end man always has somebody: with nobody blocking, kicking or pulling on him, the outermost blocker on the play side takes him instead of his own job~~ (withdrawn 17 December: five men re-sorting their assignments in the second before the snap fixes the outcome, not the play; the blockers keep the play's assignments). In the scheme without a design (each lineman his man, the double at the hole) the end men are given first, to the outermost blocker on each side. | Runblock tool · Run report |
| GS-7g | **The run game report** (`tools/grid-runrep.mjs`): designed runs from real games by scheme, concept, the defence's call, package, cover and front, the numbers in the box against the blockers, how much run the defence expected, the down and distance, the field, personnel and formation, under centre or the gun; who made first contact and whether he had been blocked, which side of the play he lined up on and whether outside the end blocker; where the runner crossed the line. **The run blocking read-out** (`tools/grid-runblock.mjs`): for each run stopped behind the line by a man nobody blocked, his job and side, and whether anybody had been given him. | Report |

**As built (Stage 67)**: unblocked men first to the runner behind the line, 24 games: 241 → 178 (of about 1,000
runs); the left-most lineman unblocked on the play side 64 → 28. The run report, 36 games: 3.6 → 3.9 yards a carry,
losses 20% → 18%, 10+ runs 9% → 10%; first contact by a man never blocked 71% → 66% (more are now blocked and get off it:
behind the line, never blocked 350 → 293, shed a block 196 → 277). Offence report: 4.0 yards a carry, losses 16.9%, 22.2
points a team a game. **Open**: the left-most lineman is still first to the runner on half the runs for a loss, now mostly
beating the block he is given (a tackle reaching a wide end) or chasing from the back side (on runs to the right he makes
39 of the hits behind the line; the right-most man on runs to the left, under 3); kickers coming from the slot or the
backfield reach the end late; the toss loses ground on 41%.

## Stage 68 — Who makes the first hit, against what the play left him (17 December)

The owner's direction: the comparison data is a signal, not a target; the line sticks to its assignments (it could adjust,
but five men re-sorting in a second is not the norm), so a fix belongs where the sim does not match the play, not where an
outcome is not liked. Stage 67's re-sorting of the play side's end man is withdrawn (GM-9n above); depth in "nearest"
(GM-9m) and the end man within reach of the outermost blocker stay (those are the assignments as drawn being blockable).

| ID | Requirement | Check |
| --- | --- | --- |
| GS-7h | **Who makes the first hit** (`tools/grid-firsthit.mjs`): every designed run's first tackler by where he lined up against the play (the play side or back side, the end man, an inside lineman, the nose, a backer, deep, outside), whether the play's assignments at the snap gave him to a blocker or left him free, and, given, whether the blocker got to him; per scheme, with the men each play leaves free at the snap. | Report |

**As measured (Stage 68, 36 games, 1,561 runs, 3.9 a carry, losses 18%)**: safeties are free by every play and make the
hit 9% of the time at 10.7 yards a carry (as a well-blocked run should end); the backers are mostly free at the snap
(the climbers' to find) and hit at or past the line. Against what the plays are drawn to do: **a play-side inside
lineman is left free by the play itself** on the outside zone (56% of his hits), the sweep (66%), power (62%), the trap
(44%) and the counter; **power's play-side end man is left free** (45% of his hits: no kicker from the one-back sets);
**pulling kickers do not get there**: the counter's end man 58% "given to a blocker who never got there", the jet's
69%. The play-side end man on the zone, duo, dive and iso is blocked and gets off the block (a matchup result).

## Stage 69 — The pulls get there; the line call before the snap (17 December)

The owner's direction: a play is drawn to men (or, in zone blocking, to spaces and levels); the play carries enough for
the centre (with the passer) to re-sort who blocks whom before the snap, which is his job; a man with no man has second
jobs (a double, a chip, up to the next level, turn round and hit something); sometimes the line is simply out-schemed
(a lineman drops, a backer or a back comes off the edge), and that is all right. And: are the kicks working?

Measured in the play sim (the counter, a guard kicking and a tackle leading): the tackle **stopped dead for half a
second** behind the guard (both pulled in the same lane, a yard behind the line: the one behind waits for room, GM-45b);
the guard **never crossed the line**: his path was held a yard and a half behind it (`min(lane, man - 0.5)`), so when
the end came upfield the kicker sat under him; and when the man he was kicking was already in a team-mate's block he
kept going at him.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-9o | **The kick**: flat along his lane while his man is further across than he is deep, then up at the man's inside hip, across the line if that is where the man is; his man already in a team-mate's block, he turns up through the hole on the first backer (his second job, the lead). **The lead behind a kick** pulls a body deeper and wraps up inside the kicker, not in his lane. | Play sim · First-hit tool |
| GM-9p | **The line call**: before the snap the centre reads the front against how the play's blocking falls on it and may re-point the men the play left without a man (an uncovered lineman going up a level, an end in tight with nobody) onto a man on the line the play left free on its side, within his reach; a man with an assignment keeps it. The call is a read (the *check* shoot): the centre's reading against the middle backer's disguising it. Won: every free man found a blocker; held: the one nearest the hole; nothing: the play as called; turned round: he reads the wrong man and the spare man goes up onto the wrong backer. A blocker still without a man after it has his second jobs as before (GM-9j: a chip on the next block in reach, then up to the next level, the threat nearest the ball). | First-hit tool |
| GS-7h | (more) The first-hit tool now says how the line call went on each run, and splits a man the play left free into: off the line (the climbers' and the runner's), the call missed him (nothing, turned round), or **no blocker to spare** (out-numbered on that side: out-schemed, not out-played). | Report |

**As measured (Stage 69, 36 games, 1,562 runs)**: the counter's kicker "never got there" on 58% of the end man's hits
before, none after (blocked and beaten 29%); power's still 31–35% (the fullback's or the slot's kick from the
backfield). The line call is needed on a quarter of runs (trap 70%, power 51%, the rest 8–27%): won 7%, held 9%,
nothing 3%, turned round 5% of all runs. A play-side man on the line left free is now mostly out-numbered (29% of a
play-side inside lineman's hits, 46% of the back-side end's). 4.0 yards a carry, losses 18%, 10+ runs 12% (10%);
offence report 21.2 points a team a game, 3.9 a carry. **Open**: power's kick from the backfield; the trap (1.5 a carry
in this sample).

## Stage 70 — Why the pulls still lose: the men left for the pullers, and when everyone gets there (17 December)

Diagnosed with the engine's plan kept per run (`globalThis.RUNPLAN`), the first-hit tool, and play-sim traces of each
puller's path, speed, the room in front of him (GM-45b) and who was in his way.

- **The man the play leaves for a puller was given to somebody else too.** In the designs' assignments nothing kept the
  trapped man or the kicked end for the puller: on 97% of traps the trapped man was also given to a tackle or the
  centre; the kicked end on 52% of counters (the tight end, the fullback) and 29% of power. And the man over him on his
  way up (the guard on a trap, going to the backer) picked him as his climb target, or ran into him and so blocked him.
  The trapper then found his man taken and turned up as a lead (Stage 69's second job): the trap was never thrown.
- **The puller ran into the passer.** Handing off, the passer came straight back a yard, into the pullers' lane: the
  trapper stopped dead behind him (the room in front of him, 1 yard a second).

| ID | Requirement | Check |
| --- | --- | --- |
| GM-9q | **The men left for the pullers are theirs**: in a design's assignments the trapped man and the kicked end man are given to nobody else; a climber does not pick him; a blocker going by him does not mean to block him (they meet as a collision, GM-34, and he is still the puller's). | Pull read-out |
| GM-9r | **The passer gets out of the pullers' way**: with men pulling behind the line he opens and takes his depth behind their lane to hand the ball on. | Play sim |

**As measured (Stage 70)**: the trapped man, the kicked end given to anybody else by the play: 0% (97%, 52%, 29%).
The puller first to his own man: counter 56 of 113 (15 of 73), power 29 of 55 (15 of 58), trap 12 of 95 (3 of 99). The
run report, 36 games: 3.7 yards a carry (4.0), losses 21% (18%): the plays now run as drawn, and the trapped and kicked
men, left alone as the play means, get into the backfield before their pullers do. **Where the sim still differs from
the play: when everyone gets there.** The pullers meet their men at 1.3–1.6 s (a trap's pull is three to four yards);
the trapper first steps back a yard to his lane, then turns up, reaching 5 yards a second only after 0.8 s. The backs
reach the line at 1.5–1.9 s on the inside runs (2.5 on the counter) from 5–6 yards deep. The trapped man, untouched by
design, is two yards into the backfield by 1.2 s.

## Stage 71 — Big men's acceleration measured; the pull flat and with his blocking feet (17 December)

The owner's direction: in PAST, power is acceleration (and holding against another's); agility keeps speed through a
change of direction; big men, with their power, should get up to speed quickly and not be victims of their size in
tight spaces. And the trap's path looked wrong.

Measured (`tools/grid-motion.mjs`: each position's PAST in each skill, after his frame, and the motion it gives, with the
first 5 yards from a standstill, the 40 and the three-cone run in the engine's steering): acceleration is already power's
(GM-40). A lineman in his **blocking** PAST has the most acceleration on the field (25.8 yards a second each second, 5
yards in 0.90 s, as quick as a back with the ball); in his **running** PAST 19.8 (5 yards in 1.00 s). The turn is
agility's: linemen 26–29 against backs' 33. **What was wrong: a pulling lineman moved on his running PAST** (the pull was
missing from the jobs that move a man on his blocking numbers; the climb, the stalk and the block were in it).
**The trap's path**: the puller first stepped back a yard to a lane behind the line, then turned up (a plant), and
reached 5 yards a second only after 0.8 s.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-9s | **A pull is a block on its way**: the puller moves on his blocking PAST, as on his block and on a climb. | Motion tool |
| GM-9t | **The pull is flat**: the trap and the kick go along the heels of the line, a body behind where he stood, not a step back first; the lead behind a kick two bodies deeper than that (behind the kicker, wrapping up inside him). | Pull read-out |
| GS-7i | **The ball carrier's speed** (`tools/grid-runspeed.mjs`): past the line, his speed and how much he turns each tenth against the nearest free defender in front of him. | Report |

**As measured (Stage 71, 36 games)**: the trapper meets his man at 1.19 s (1.58), first to him 24 of 80 (12 of 95); the
trapped man first to the runner 21% (30%). Power's kick 1.38 s, the counter's 1.56. The run report: 4.3 yards a carry
(3.7), losses 19% (21%); counter 4.9, power 3.2, trap 2.0. **The ball carrier past the line**: 7.9 yards a second with
nobody within 10 yards in front of him, 6.5–6.9 with a free man 2–10 yards in front, 5.9 within 2; turning 12 degrees a
tenth on average at 4–10 yards (5 in the open), 12% of tenths turning 20 degrees or more: he keeps re-picking his lane
(GM-9b's lanes, read every tenth against every free man in front) and pays for each turn in speed.

## Stage 72 — The trapper first to his man; the approach check tried and held back (17 December)

**The trap.** Traced in the play sim over six fronts (216 traps, `the trapper first` = the first offensive man to engage
the trapped man): 25% at Stage 71. Three things in the sim, none in the play:
- the man over the trapped man, going up to the backer, still met him and blocked him: the collision rule (GM-9q)
  only applied inside a body's width, and a block starts at arm's length (GM-47); it now applies at any meeting;
- once the trapper was on his way to block (his job a block, not a pull) the climbers no longer counted the trapped man
  as his and picked him up; a man a puller has, pulling or blocking him, is the puller's to the end;
- the trapper's path flipped each tenth between "flat" and "up" (the 45° rule at the threshold), a plant each time:
  turned up, he now stays turned up; and the trap's pull is at the depth he stood (three yards across, no step back).

| ID | Requirement | Check |
| --- | --- | --- |
| GM-9q | (more) A man a puller has, pulling on him or blocking him, is his: no climber picks him, and a blocker who meets him without meaning to block him only collides with him. | Trap read-out |
| GM-9t | (more) The kick turns up once and stays turned up; the trap's pull at the depth he stood, the kick a body behind. | Trap read-out |

**As measured**: the trapper first 55% (25%), on his man at 1.07 s; the rest mostly the trapped man getting to the back
first (the trapped man slides toward the ball as the back comes at him). Trap 2.0 → 3.6–4.0 a carry. Comparing whole
run reports a stage apart: the same code twice gave the outside zone 5.0 and 2.9 a carry (36 games each): a scheme's
average moves 2 yards between samples on the long runs alone, so only large changes in one scheme read as change.

**Correction to Stage 71**: the ball carrier's slowing near a free defender (6.5 yards a second at 4–10 yards) was the
catch and run's, not the designed runs': the read-out mixed both. Split (`tools/grid-runspeed.mjs`), designed runs keep
7.5–8.2 yards a second with a man 2–10 yards in front (8.8 in the open); after the catch 6.2–6.5 (7.8 in the open),
turning 12–13° a tenth.

**The approach check (built, measured, held back)**: a once-per-defender read at the range the runner must start dealing
with him (the runner's carrying against the defender's tackling): won, his angle now; nothing, after his reaction; held,
after his recovery; turned round, he pulls up short of the man's reach for his reaction. Every cost his own motion's.
Over 95 checks in the play sim: won 6%, nothing 59%, held 12%, turned round 23%; with it on, designed runs fell from 3.8
to 2.9 yards a carry (runs of 10+ 9% → 6%) and slowed near defenders (8.0 → 6.8 yards a second at 2–4 yards). Held back
for the owner: the runner nearly never wins that read, and its most common result (nothing) costs him a late cut.

## Stage 73 — A drawn line is legs with a break, not a rule every tenth (17 December)

The owner's correction: a play's drawn line is not a line the man runs exactly, nor a rule worked out afresh each tenth;
it is the man's intention in legs: he runs leg one until its condition is met, then breaks onto leg two to finish on his
target (the man he is going for), as he would in a game; true of the offence, the defence, zones and all. Stage 72's kick
and trap path was a rule in a vacuum (flat while his man is further across than up, else up), and latching it only
stopped it flipping.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-9u | **The pull in two legs** (the trap and the kick): leg one, flat along his lane toward the spot across from his man's inside, where his man will be by the time he gets across; the break when he is across from it, or when his man has come to him (within his reach); leg two, at the man, where he will be when he gets there, his inside hip, to block him out. The lead's legs as before: along to the hole, then up through it on the first backer (the climb). | Pull read-outs |

**As measured (play sim, six fronts)**: the trapper first to his man 60% (55% at Stage 72, 25% at 71), on him at 1.03 s;
the counter's kicker first to the end man 86 of 180 (78 at Stage 72), on him at 1.45 s, the back still first to that end
58 times (60). The run report (36 games): 3.4 yards a carry; power 3.2, counter 3.2, trap 2.5 (each within its spread
from sample to sample, Stage 72). **Open**: the drawn lines elsewhere still worked out each tenth rather than in legs
with conditions are to be gone through (the coverage drops and their breaks, the climbers, pursuit angles, the
receiver's adjustment to the ball), and the counter's end man still gets to the back first a third of the time.

## Stage 74 — The approach read, one roll like every read (17 December)

The owner's direction: a read is one roll, the runner's pick of power, agility, speed or technique against the
tackler's, compared on the table: about a quarter of the time either side wins and about half an escape, and the
balance is in what happens to each man in each result; a runner who gives up ground on purpose gets cut (offensive
players do not give up ground); if a runner almost never wins a read, the read is wrong.

Measured: the solver is the same for every roll (`tools/grid-rolls.mjs`: every roll's result by kind, play sim): a
single slip roll comes out the runner 28%, his escape 46%, the defender's escape 10%, turned round 16%; other single
rolls 25–46% to the engager. **Stage 72's check used the slip's progression** (its table has two phases: round a man only
by winning both), so the runner won 6%: the read was wrong, not the solver. Ground given back with the ball
(`tools/grid-ground.mjs`, 24 games): on designed runs after the handoff, none of a yard or more outside a tackle; after
the catch 3% (none of two yards). Stage 72's "turned round" was the matchup's name for the defender's win (the runner
pulled up short of the man's reach), not a runner going backward; it is gone now.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-46g | **The approach read** (past the line, in the open; behind it he reads the line, GM-9b): a free man coming at the runner in front, at the range where he must start dealing with him (as far as the two close in his reaction and his recovery), is read once, one roll: the runner's carrying against the defender's tackling. Won: he takes his angle now, to the spot beside the man out of his reach, a gentle line at his speed. ~~His escape: he keeps his line and his speed. The defender's escape: he takes the angle after his reaction~~ (Stage 75: an escape is one result) An escape: he takes the angle late, by as much of his reaction as the defender's number in the trait he answered with keeps him against the runner's own in it, a sharper cut his plant pays for. Turned round: the defender has him squared: no angle, he comes on (no ground given), and his go at making that man miss when they meet is gone. Every cost his own motion's (his reading's timing, his agility's plant, the defender's reach). | Play sim · Runner speed |

**As measured (Stage 74)**: approach reads (84 in the play sim): won 20%, his escape 40%, the defender's 23%, turned
round 17%. Designed runs past the line: 9.0 yards a second in the open, 7.4–7.7 with a free man 2–10 yards in front (7.5–8.2
without the read). The run report: 4.0 yards a carry, losses 20%, 10+ 9%. **Open**: after the catch the runner is slower
near a free man (5.6–6.5) and turns more (13–17° a tenth) than a designed run's: the catch-and-run's own steering, not
yet traced.

## Stage 75 — An escape is one result (17 December)

The owner's question: is the read two rolls on a prop, or head to head; and why would "the defender's escape" come out
lower than the runner's? It is head to head: one roll, each picks his move by his own numbers (the runner from his
carrying, the defender from his tackling), and the table gives one result for both: the runner's win, the defender's
(turned round), or an escape, which is nobody's. The solver's own split of an escape into "nil" and "hold" is only whose
numbers were ahead in the traits they picked (the runner's more often, his carrying numbers being the higher): Stage
74 read it as two results ("his escape", "the defender's escape") and gave each its own effect, which made one result
two by a line drawn in it. Measured (the roll alone, 40,000 times): equal men 26% won, 50% escaped, 24% turned round; a
back carrying against a backer tackling 27 / 54 / 19 (where the two pick opposite traits the stronger can move the
result a step his way, MX-9).

| ID | Requirement | Check |
| --- | --- | --- |
| GM-46g | (more) **An escape is one result**: he takes the angle late, by as much of his reaction as the defender's number in the trait he answered with keeps him against the runner's own in it (worked as every escape's give is, GM-12j: the one's number less what the other's holds back), a sharper cut his plant pays for. | Play sim · Runner speed |

**As measured (Stage 75)**: designed runs past the line 7.6–8.2 yards a second with a free man 2–10 yards in front, 8.5 in
the open, turning 7–9° a tenth (10–11 at Stage 74). The run report: 3.4 yards a carry, losses 20%. **Losses** are whole
yards behind the line of scrimmage, where the ball is spotted (18% of designed runs lose a yard or more; none lose part
of a yard: the spot is to the yard), and every one is a run that failed.

## Stage 76 — Why runs lose: the read-out (17 December)

The owner's question: have the run changes since Stage 63 moved the losses, or only been reported? They have not moved
them: through Stages 63–75 a fifth of designed runs lost yards in every 36-game report, the same within the noise. The
changes fixed places where the sim did not do what the play drew; none was aimed at the losses. So the read-out starts
again from the losing runs themselves.

| ID | Requirement | Check |
| --- | --- | --- |
| GS-7i | **Why runs lose** (`tools/grid-negative.mjs`): every designed run of real games put in one band by its yards (a loss, no gain, 1–3, 4+), and for each band: **when** (the hand-off, the first hit, the runner over the line), **where** (the first hit's depth and how far across from the play's hole), **who** (the first man to hit him, where he lined up, what the play gave him), **how** (each block roll on that man, the off-block releases of GM-49b and whether the block had had a roll, the runner's slip rolls, the tackle's first roll) and **why** (one reason a run, the first that fits, in a fixed order). With the engine's plan (`RUNPLAN`) and every roll of the snap (`SNAPLOG`: the play sim's roll log, PS-3, kept on the game's snap, with GM-49b's releases) kept for read-outs only. | Report |

**As measured (Stage 76, 36 games, 1,492 designed runs)**: loss 20%, no gain 20%. The losses: first hit 1.9 yards
behind the line at 1.3 s (the runner has it at 0.6 s), 94% behind the line. The man who hits him was **blocked and came
off it before the block had a single roll** in 35% of losses (16% of no-gains, 7% of 4+ runs): GM-49b's release (the
blocker no longer in his way to the ball) fires 4–8 times a run, three in four of them before the block's first roll
(0.45 s after it starts), 0.1–0.2 s after the two met, with the men still getting into the fit the contact sets them
(the meeting is at arm's reach and to one side, GM-47, and the fit puts the blocker between the man and the ball; the
release judges where they actually stand on the way to it). Left free by the play on the line: 24% of losses (6% more
where the line call missed). No gain: half are met at or past the line with no ground after the hit (0.3 yards after
contact on average; the first tackle roll is an escape 70% of the time, about three tackle rolls a run).

## Stage 77 — Off a block only after its roll (17 December)

Stage 76 found the man who hit the runner in a third of the losses had been blocked and let go before the block had a
roll: GM-49b judged every tenth whether the blocker stood in his way to the ball, and with the two still getting into
the fit the meeting set them (at arm's reach, to one side) it let him go 0.1–0.2 s after they met, 4–8 times a run. The
owner's call: block quality comes from where the roll moves the defender and where the blocker is against the runner; a
roll once started is finished before another; whether he is off it is a check after the escape, judged from where the
block puts the blocker, not where he happens to be standing.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-49b | (more) **Off a block, after the roll**: a run block, climb or stalk runs to its roll; nothing parts them on the way. After an escape and its ground (GM-9i), the blocker is judged at his place in the block (between the man and the ball, as the contact sets it): still between the man and the ball, going to the ball the man must get round him or through him (they meet again: a new block, with its own roll); not between them, he is off it, his way to the ball open. Turned round (GM-8a), a shed, a pancake, the play past them: as before. | Report · Play sim |

**As measured (Stage 77, the same 36 games)**: losses 20% → 12%, no gain 20% → 17%; 4.9 yards a carry (24-game
offence report, median 2), first hit behind the line in 91% of losses (now a fifth of them a man the blocker reached
with no roll: the release is gone, so these are other causes, for the next read). Off-block releases 0.05–0.4 a run, all
after a roll. Left free by the play on the line: a third of the remaining losses. No gain: 60% are met at or past the line
with no ground after the hit.

## Stage 78 — The double team waits for the roll (17 December)

The owner's call: a second blocker arriving on a block already under way is the next block, not a hand in the roll
already going; the double at the snap, both men already able to engage, is the first roll; after a counter the second
man may make it a double or a pass-off; a double can come on a later roll, or fall apart if the man is turned so the
blockers can no longer get in his way.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-49d | **A second blocker waits for the roll**: a roll once started is finished before another. A second blocker (a designed double, a man whose own was taken, a chip) on a run block, climb or stalk: before the block's first roll and in the man's way to the ball, he is in it, the first roll a double (an elusive man may slip a designed double, as before). After it, he waits on the man, on his ball side at his body, till the roll is through; then: the block still on, he in reach and in the man's way, the next roll is the double (three at most); the block gone (shed, escaped), the man free and he in reach and in his way, he takes the man himself (the block passed off); out of reach or not in his way, no double (he goes on with his job, and may wait on a later roll). | Play sim · Report |

**As measured (Stage 78)**: play sim, 180 inside runs against three fronts: offensive doubles 441 → 195 (at the snap 86
→ 74; on a later roll 355 → 121), passed off 19. Real games (36): losses 12%, no gain 18%; offence report (24 games)
4.1 yards a carry (median 2), loss 10.9%. The losses now: a third a man the play left free on the line, a fifth a man
his blocker reached with no roll yet.

## Stage 79 — Four on five: the designs leave nobody on the line (17 December)

The owner's question: base against base is four rushers against five blockers, so why is a lineman so often unblocked?
Read from the plans at the snap (12 games): against a four-man line, **64% of designed runs left a defensive lineman
with no blocker given him**, while one or two of the five linemen had nobody. Three causes, all in what a design's jobs
meant, none in the play:

- **The back side end on a reach (outside zone, stretch, toss, jet, sweep):** a reach took only a man toward the play
  side, so the back side tackle, with the end lined up outside him, had nobody and the end was nobody's, though GM-9n
  gives the end man on each side to the outermost blocker on that side.
- **A reach reaching past the next man out:** inside out (GK-17b), a guard on a reach took the end 4 yards outside him
  (over the tackle), so the tackle (or the end in tight) was left with nobody.
- **A third man on a double (duo):** the guards and the centre all on the one man at the hole, a triple, the man
  beside him free.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-9v | **A reach is his gap; a double is two**: a reach block is on the man in his play-side gap: outside him (a shade, 0.8 yards, inside still his) and not yet the next blocker out's (a man that shade inside the next man out, or beyond, is the next man's); the outermost blocker's gap runs on to the end man. The end man on each side is the outermost blocker's on that side for a man, a reach or a down block, whichever way he lines up from him (GM-9n). A double is two on one (GM-9a): a third man given the double takes his own man (the nearest in reach nobody has). | Play sim · Report |

**As measured (Stage 79)**: against a four-man line, a lineman left with no blocker given: 64% → 4% of designed runs
(12 games). The losses hit by a man free on the line (16 games, 43): 31 against more men in the box than blockers, most
of them the 46 bear (8 in the box to 6 or 7); with a spare blocker on the play in 37 (a climber or a reach with nobody in
his gap). Real games (36): losses 12%, no gain 17%; offence report (24 games) 5.4 yards a carry (median 2), loss 11.9%,
26.7 runs a team a game. (Also: the box score's player of the game can be a bench man in on a package; he is named
from the bench, as the engine numbers him, not left blank.)

**No gain, read (Stage 79)**: of runs first hit within half a yard behind to a yard and a half past the line (8 games,
208), 30% are a sure tackle (GM-10c: clean, head on); in them the median ground after the hit is 0.0 and 62% gain
nothing, the runner at 5 yards a second (median) into a tackler standing or coming at 2: GM-10c takes all his momentum
but what his power over the tackler's keeps. The other tackles (angle, behind, dive): median 0.8 yards after, 28% gain
nothing.

## Stage 80 — The sure tackle by the roll and PAST (17 December)

The owner's call (the first build of this stage, a pile carried by each man's weight times power and speed, was
withdrawn the same evening as a new concept where one already existed): power already has weight in it and speed
height (GM-40); the roll decides what happens and the PAST comparison how far, inside a range of yards for the
situation. A power roll where the tackler's power is the more: held, no ground. The runner's number the more, on any
roll, a tackle won included: ground forward by how much more, up to the situation's most.

| ID | Requirement | Check |
| --- | --- | --- |
| GM-10e | **How far on, going down**: going down in a tackle, the runner's number in the move rolled (carrying, his frame on it: GM-40) against the tackler's (tackling, his frame on it) is how far on he gets, as a share of the most the situation allows: nothing when the tackler's is the more; in a sure tackle at most his own length (he falls forward, reaching); in any other at most the tackler's reach and his own length. A big hit head on still drives him back (GM-36a), and the reach for the line (GM-39) is as before. In a sure tackle the meeting and its escapes use the same frame-on numbers (GM-10c otherwise unchanged). | Report |

**As measured (Stage 80)**: the runner's number over the tackler's, going down (10 games): in a sure tackle, an agility
roll 0.17 at the median (0.3 yards on), speed 0.04, power 0 in 82% of them; in the other tackles, agility 0.17 (0.4
yards), power 0 in 58% (a big hit there drives him back). Real games (36): losses 11%, no gain 15%; offence report (24
games): 4.5 yards a carry (median 2), loss 11.2%, 2.1 yards after first contact.

## Stage 81 — Calibrating how far on (17 December)

The runner's number over the tackler's going down (frames on, in the move rolled; 24 games, 1,214 tackles) ran −0.42 to
+0.52, 95% inside ±0.26, median +0.04; a sure tackle's agility roll +0.17 at the median, speed +0.07, power −0.05. Read
raw, as a share of the most, it gave a third of a yard. The owner's calibration: shift the decimal one place, so a tenth
ahead gets all of it (the quick man winning on agility gets his length regularly; speed and technique only when a bit
over their median).

| ID | Requirement | Check |
| --- | --- | --- |
| GM-10e | (more) The share is the runner's number over the tackler's times the tuner `downEdge` (10: a tenth ahead gets the most), none when behind. | Report |

**As measured (Stage 81)**: going down (10 games), the share of the most: sure tackle agility 1.0 at the median (1.9
yards on), speed 0.48 (0.9), power 0 in 56%, technique 0 in 67%; other tackles agility 1.0 (2.3 yards), speed 0.48
(1.1), power 0 in 55%. Real games (36): losses 9%, no gain 12%; ground after the first hit 1.4 yards for 1–3-yard runs.
Offence report (24 games): 5.4 yards a carry (median 3), loss 7.9%, 3.1 yards after first contact, 26.2 runs a team a
game (pass 55.5% of plays), 24.6 points a team a game.

## Stage 82 — The season's patterns, read from the matchups (17 December)

A 15-game season (`tools/grid-season.mjs`, 180 games) showed backs carrying near every run and leading in catches,
receivers short of yards, outside backers leading in tackles, few sacks against many tackles for loss. Read from every
roll of 12 games (`tools/grid-patterns.mjs`, SNAPLOG):

| ID | Requirement | Check |
| --- | --- | --- |
| GS-7j | **The patterns from the matchups** (`tools/grid-patterns.mjs`): who carries (a team's top carrier's share), who the ball goes to (by position: share, the nearest defender at the throw, caught, air yards, which read, under pressure), the route rolls by receiver and matchup, the rush (passrush rolls a dropback, the rusher's first win, the throw, sacks), who tackles (run and pass, first hit, share of the field, the tackle rolls), every roll kind, and what the two men picked in each (the same trait, the opposite, another). | Report |

**As measured (Stage 82, 12 games)**: a team's top carrier has 89% of its designed carries. Targets: receivers 64%
(air 6.1 yards at the median), backs 26% (−0.3; 47% of them a man not in the passer's reads), ends 9%; the nearest
defender about 3 yards off at the throw for all of them. The rush: 19 passrush rolls a dropback, the rusher's win 37%
of them (a tackle on a guard or centre 47%, the blocker's counter 8–10%); a rusher wins one in 96% of dropbacks, the
first at 1.2 s (median); the throw at 1.7 s (2.1 after a rusher's win, 1.1 before any); sacked 3%. Tackles: outside
backers 13% of the men on the field, 38% of run tackles and 22% of pass tackles. **In every kind of roll, the two men
picked the same trait 25–37% of the time and that is always the engager's win (MX-1); like men pick alike (two power
men: power), so wherever the engager and the engaged are strong in the same trait the engager wins more than the 25%
the table gives with even picks**: passrush 37% (the rusher), runblock 42% and climb 37% (the blocker), tackles
33–37% (the tackler), against counters of 5–16%.

## Stage 83 — Anatomy of half a season (17 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GS-7k | **The anatomy of a stretch of season**: `DUMP=<file> node tools/grid-season.mjs <weeks>` keeps every snap as a row (the call, the situation, the carrier and his wind, the throw and the others out on routes at that moment, the rush, the hit and the stop, the defence on the field) and every roll as counters (by kind, by the two men's positions, by what each picked and whether their best traits are alike), with who was on the field; `node tools/grid-anatomy.mjs <file>` reports what was called and when, drives, the run game, the pass game, the rush and protection, the routes and cover, the tackles, who played, and the matchup rolls. | Report |

**As measured (Stage 83, 96 games)**: the report is `docs/reports/grid-anatomy-half-season.md`. In short: the passing
game is called short (one- and three-step drops three dropbacks in four, mesh a quarter) and read short (two reads,
then the check-down; air yards the same however long he holds it; a quarter of throws pass up a deeper, more open
man); the rush wins on 92% of dropbacks by 1.2 s but sacks on 3%; the same-trait rule pays the engager where the two
are alike (passrush 37% / 16%, runblock 42% / 6%); outside backers make a third of run tackles where the outside runs
and the short passes end; nobody rotates (the top back 91% of a game's carries, the line every snap).

## Stage 84 — A backward pass is a run (18 December)

The owner: a backward pass is a run. Read (24 games): of 1,462 throws at a man, 3 (0.2%) were thrown level with or
behind where the passer let it go (2 of 69 screens, 1 sprint-out); the screens are forward passes here, the passer
deeper than the man he throws to (thrown at 3.5 yards behind the line, from 5 to 7). They had counted as passes.

| ID | Requirement | Check |
| --- | --- | --- |
| GS-13 | **A backward pass is a run**: a throw to a man caught level with or behind where the passer let it go is a carry for that man, its yards rushing (his and his team's), a rushing touchdown if he scores; never a pass attempt, a target, a catch or passing yards. Not caught, it is a carry for nothing. | Rule |

## Stage 85 — The proposal built (18 December)

The owner agreed the proposal (`docs/GRIDIRON-PROPOSAL.md`) and asked for all of it, the resolver checked for bugs
first, and a season played on main after. **The resolver**: no bug. Equal men give 25 / 50 / 25 (40,000 rolls:
25.0 / 50.2 / 24.8); the one-sided opposite-trait shift is MX-13 as written; the per-kind tables with fewer counters
(runblock, tackle, sack and others: "a drive with a man's weight behind it is only escaped") are the tables' own
written choices (MX-21), not the resolver's.

| ID | Requirement | Check |
| --- | --- | --- |
| PR-1 | **One maker of every man** (`makeMan` in content/gridteams.js): the league's own 24 a team, its bench, its practice squad, every draft class and every free agent off the street, all from it; only his level (his tier) and his age differ. | Auto |
| PR-2 | **Uneven men**: his position's shape, one or two real strengths and one or two real holes among the numbers his position uses (+0.08 to +0.18 and −0.08 to −0.18), a little of his own either way (±0.05), all of it at his level. Kept with him in the save (`strong`, `weak`). | Auto |
| PR-3 | **The tiers** (`TIERS`): star 1.08, starter 1, role player 0.91, depth 0.84–0.94, practice squad 0.76–0.86, set from the league as it was (its 24 at 1, its bench at 0.84–0.94 and its first six backups at 0.9, its practice squad at 0.76–0.86). A team has one to five stars among its 24 (three on the league's average). | Auto |
| PR-4 | **No special-teams places**: returners, gunners and cover men are men of the 53 by their numbers (as before). | Rule |

**As measured (PR, season 0)**: the starters' average in their own skill 0.645–0.683 a team (was 0.642–0.675); the
bench 0.580–0.616 (0.577–0.603). Bench men better than the starter at their position in its own skill: 44 of 624
(was 29); backup backs better than their starter at carrying 4, catching 2, blocking 5 of 48 (all 0 before).

| ID | Requirement | Check |
| --- | --- | --- |
| PU-1 | **Each play picks its men by fit**: at each skill place of the offence (by the formation's roles) and every place of the defence's package, of the healthy men of the first position the place can be filled from, the one whose fit is best: what his staff has seen of him (PD-4) in what the place does on this play (a back carrying on his run, blocking on another run, catching on a pass; an end and a receiver blocking on a run, catching on a pass; the line rushing, the backers and the strong safety tackling, the corners and the free safety covering). The passer and the line stay. | Auto |
| PU-3 | **Tiredness is why a man comes off**: a man whose wind is under `spent` (0.7) is picked only when nobody else can play the place. A carry costs `carryTire` (0.02) more on top of the snap and the hits; a man off the field (the other unit's men, everyone not on) gets `sideRest` (0.01) of his wind back a snap; each man keeps his own wind on and off. | Auto |
| PU-4 | **Defence the same way** (PU-1): the line rotates as its men tire, as anyone else's would. | Auto |
| PU-2 | **The call leans to the players**: already the staff's own — its book is chosen in camp, the preseason and the week's practice by how its plays do with its men (GK-34, GL-4); nothing added. | Rule |
| PD-4 | **What the staff has seen**: every roll each man is in at practice is kept by the skill he used ([rolls, score]: +1 his win, −1 his being countered, 0 an escape), never his numbers; his worth in a skill is what the staff had of him before (his tier as last year's depth chart had it: star 0.12, starter 0.08, role 0.03, depth 0, practice squad −0.04; a draftee 0.02) plus his score over his rolls and `seenK` (30) more. Practice gives everyone reps: two in three the first string, one in six each the second and the third. A game played again uses what the staff had seen that day (kept with the game's pin). | Auto |

**As measured (Stage 85, one game after four games' camp for one side)**: that side's backs split the carries by what
the staff had seen (the role player 21, the starter 0 runs but the passing downs; the other side's starter 26), its
receivers rotate (a starter losing his reps down to 23 snaps), its line ends all 64.

| ID | Requirement | Check |
| --- | --- | --- |
| PI-1 | **Injuries at the stated rate**: the 'hurt' check four phases (was five); a big hit hurts the man hit, not the man hitting too; the check after a blow to the head its own (`concussion`, three phases); any man on the field can be hurt, the squad's or the bench's, and the next healthy man of his group comes on (the next snap's fill picks the best fit). | Auto · Report |
| PI-2 | **Injuries carry between games**: the league's injured list, each season's, kept in the save by team: each man out and the games he still misses; a game counted takes one off everyone and adds the men hurt in it for weeks; a team starts a game without its men out. A game played again has its own (its pin). | Auto |
| PI-3 | **Injured reserve**: a man out `irWeeks` (4) games or more goes on injured reserve (`ir`): his contract kept, his place on the roster open. | Auto |
| PI-4 | **The street**: for him his team signs a free agent at his position, of three off the street the one who tests best (speed, strength, agility: what a staff sees of a man it has never had), signed for the year and kept in the save; a game played again has the men it had that day. | Auto |
| PD-1 | **Draft classes to the league's spread**: 240 young men a class (more than seven rounds take; the rest the street), PR-3's tiers in the league's own mix (3 stars, 21 starters, 6 role players, 23 depth, 16 practice-squad men a team), each position by its share of a roster, each made at his level and grown into it (`youthOf`: the years to his prime taken off, as the off-season adds them; the league's own young men made the same way). | Auto |
| PD-2 | **Pick trades**: in each round a team with no gap moves down and the next team after it with one moves up to its place. | Auto |
| PD-3 | **The board**: what a team sees of a young man: his tape (what he did in college: how good he is at his trade, give or take a season's luck, ±0.06) and his tests (speed, strength, agility, measured ±0.01), each team's board its own (its scouts ±0.02); never his numbers. A team takes the best on its board at its biggest gap. | Auto |
| PD-5 | **A modest turnover**: as before (measured below). | Report |
| PC-1 | **The screen is an outside run's**: a throw behind the line is called and read as an outside run (its family `out`); no passing down asks for a screen of its own. | Rule |
| PC-2 | **Concepts keep their timing**: mesh a five-step concept, four verticals, the post-wheel and the deep cross seven-step; from the gun the drop is two steps shorter but the reads come on the concept's own time. | Auto |
| PC-4 | **His whole progression**: the concept's reads, then the rest of the routes, the backs' (the check-down) last; each read past the second a beat after the one before. | Auto |
| PC-5 | **The pocket at the throw, measured first** (the anatomy: the passer's depth, the deepest rusher, the nearest man); what each kind of win lands as waits on it. | Report |

**As measured (Stage 85)**: injuries 2.3 a game (24 games: 56; out for weeks 6: knees 4). The off-season: 85% of
starters still starting for the same team after one, 64% after three; 30 rookies start in season two (13 of them first
rounders); 83 picks traded in a draft. The passer's reads (4 games, 264 throws): first 110, second 79, third and later
35, not a read 40.

**A test season on main (b8491bd; 180 games, seed 1; report `docs/reports/grid-season-stage85.md`)**:

- League: 23.3 points a team a game, 4.8 a carry, 39.8% on third down, sacked on 4.5% of dropbacks (Stage 83: 3.0%).
- Drops: one-step 24.0% (was 35.4%); five- and seven-step 29.9% (was 12.3%). Mesh 6.1% of dropbacks (was 26.8%).
- Reads: first 39.5%, second 31.8%, third to fifth 16.1%, not a read 12.5%. A deeper, more open man passed up on
  20.3% of throws (was 25.5%).
- Backs: still 29.3% of targets. The top carrier has 86% of a team's carries in a game (was 91%). Bench snaps a
  team-game: WR 36.7, CB 31.4, RB 21.7, DE 2.2, DT 4.0.
- Injuries (first 48 games): 2.3 a game; 17 out for weeks, 12 of them on injured reserve. 37 men signed off the
  street played in the season.
- Stars: 42.1% success on carries (starters 35.7%) and 10.7 yards a target (7.9).

## Stage 86 — B and E built as agreed (18 December)

Stage 85's season showed four items not built to what the proposal says: one back carrying 29 times a game, a line that
did not rotate, backs drawing 29% of the targets and the rush wins landing nowhere. The causes:

- **PU-1/PU-4**: the fit was one skill per position (every run asked "carrying"), so the best carrier won every run. The
  proposal says each place's fit is what *that play* needs.
- **PU-3**: a man's wind was kept by place, and the snap's substitutions were undone after it by resetting the place
  without the wind, so a man came back fresh; a spent man sat one snap; only a carry counted as hard work.
- **PC-4**: the check-down was still a choice beside the reads (the shallowest man under duress after the reads; the
  nearest man open on the move).
- **PC-5**: only measured, not built.

| ID | Requirement | Check |
| --- | --- | --- |
| PU-1 | **The place's need on this play** (`placeNeed`, gridstaff.js): a carrier's run (`carry:` its type), a receiver's route (`route:` its name, running and catching), a pass set (`pass`), a run block by its job (`run:` the job). The staff's record of each man (PD-4) is kept by skill and by need; his worth at a need is his rolls at it with his worth in the skill standing for `seenK` more. Each place is filled with the man whose worth at what it needs on this play is best. | Auto |
| PU-4 | **The defence by what its call is set for**: its run call (`box`) puts on the men best against the run (`vsRun`: the line taking on blocks and tackling, everyone tackling), any other call the men best against the pass (`vsPass`: the line rushing, the backs covering); practice keeps each defender's rolls under the play he faced. | Auto |
| PU-3 | **Wind is the man's**: it goes with him from place to place, off the field and back (the snap's personnel undone man by man, `seatMan`). A snap costs `snapTire`; each yard of hard running (over six-tenths of his top speed) `runTire`; each contact (a block, a rush, a tackle) `tugTire`; being taken down or taking a man down `hitTire`; all over his stamina. A man who comes off spent (under `spent`) goes back on only once `rested` (0.85). Its direct effect stays `legs` (0.25). | Auto |
| PC-4 | **The check-down is the last read only**: under duress through his reads he throws it away or holds it; held by one man, or on the move, he throws to the first man open in his progression from the read he was on. | Auto |
| PC-5 | **A rush win lands by its kind** (`landRush`): power, the block's ground (as before); speed off the edge, on round the arc past the passer's depth before he turns in; an inside man's speed, through at the passer; agility over the top to the passer's side (a swim) goes at him, to the far side (a spin) goes across a beat first; technique, off the block where it was. A protector with nobody to block takes a freed rusher whom no one standing in his way has, his beaten man included. | Auto |
| PU-5 | **The same-play read-out** (grid-anatomy 8b): in each team's runs of one kind and throws on one route, the other men's results against its starters'. | Report |

**As measured (a season on main, 180 games, seed 1; `docs/reports/grid-season-stage86.md`)**: the top carrier's share
of a team's carries in a game 70% at the median (59% at the lower quartile; Stage 85 86%, Stage 83 91%); a back's wind
0.94 on his first five carries, 0.81 past his 25th. Bench snaps a team-game: RB 25.8, DE 7.5, DT 8.2, NT 10.1 (Stage 85:
21.7, 2.2, 4.0). Backs 18.2% of targets (29.3%); a throw to a man not in the reads 0.1–1.5% by position (Stage 85: 35.9%
of the throws to backs). A deeper, more open man passed up on 16.3% of throws (20.3%). Sacked on 5.7% of dropbacks.
Rush wins in six games: technique 39, power 28, spin 28, swim 24, speed 4 (2 off the edge); 19 picked up by the next
protector. The other men against the starters in the same plays: carries 4.1 against 4.3 yards, 33.6% against 35.6%
success; targets 7.1 against 9.8 yards, 75.8% against 71.6% caught. Men signed in season had 19.2% of the carries.

## Stage 87 — reads against the picture (18 December)

The requirements are RD-1 to RD-6 in `docs/GRIDIRON-READS-PROPOSAL.md`, as settled. They replace the passer's read
against one cover man (MX-5's "a passer reads a route against its cover" is now read as the route against what is
round it, GM-13j's prop), GM-13d's skip of an open man the passer doubts, the scramble drill's fixed paths (GM-13r),
and the cover's eyes at the throw (GM-25's shoot of the passer against the man). Tables `pread`, `dread` and `space`
(gridmatch.js); tuning `starEase`, `starRead`, `starPlace`, `awayBall` and `readCost`.

## Stage 88 — the off-season as a market (19 December)

The requirements are OS-1 to OS-12 and OS-6a in `docs/GRIDIRON-OFFSEASON-PROPOSAL.md`, as agreed. They replace
Stage 33's off-season (GL-1 … GL-3: the draft for the biggest gap against fixed counts, and free agency as a fill)
with a market every team runs the same way:
- each team reads how the winners in its division and conference won
- its board weighs a man by what its staff sees of him, with a bonus for what it wants
- re-signings, the veterans' market, trades, the draft (its class leaning to what the league wants) and the undrafted
  take each team to 90
- the cutdown keeps 53 by the board, what camp showed and the roster's balance
- the free agents left mostly retire

Stage 33's off-season stays behind `market: 0`. The games now keep each side's team line and each man's line, and
each man has an id. The league server plays camp with the 90 and writes `seasons/<n>/offseason.json`. Tuning:
`market`, `confW`, `chase`, `classPer`, `draftLean`, `draftLift`, `campN`, `balance`, `upside`, `prodW`, `tapeVet`,
`campW`, `tradeMax`, `tradeEdge` and `poolPer`. The A/B (OS-12) is the data repo's `ab.yml`, read out by
`tools/league/compare.mjs`.

## Stage 90 — importance from the players' own lines (19 December)

The requirements are OS-1r, OS-2r, OS-3r and OS-17 in `docs/GRIDIRON-OFFSEASON-PROPOSAL.md`. The hand-written table of
positions behind each team measure is gone:
- **Importance from the players.** Each role has its own stats, each counted once by the man who did it. A position's
  importance is how its men's production went with winning.
- **Wants and needs.** Wants are a ranked list, and needs (roster holes) are filled first.
- **New counts.** The game counts new lines without changing the play: air yards and yards after the catch, placement,
  the pocket's clean time, pressures and sacks charged to the beaten blocker, block steps won, lost and downhill,
  pancakes, run stops, the cover's targets, catches, yards, scores and picks against, routes covered, punts' net.
- **Tuning:** `wantDecay` and `needW`.

## Stage 89 — front offices, the salary cap, plans, the class's range (19 December)

The requirements are OS-13 to OS-16 in `docs/GRIDIRON-OFFSEASON-PROPOSAL.md`, the owner's answers to the A/B:
- **Front offices.** Each team has an office with PAST in scouting, planning and dealing. Its reads of men, trades and
  contracts are rolls through the matchup: the new gridmatch tables `scout`, `deal` and `terms`.
- **A salary cap.** Asks come from a man's share of the league at his place, rookies are paid on a scale by pick, and
  the cap is the average team's asking. Teams re-sign, sign and cut within it.
- **Plans.** Each team keeps a plan from year to year and re-reads it on a planning roll (`plan`); a losing team tries
  harder.
- **The class's range.** No young man comes in above the league's own range, and the rest of a larger class are camp
  bodies.

Tuning: `orgDrift`, `tryHarder`, `cap`, `payMin`, `payTop`, `payCurve`, `payLean` and `rookieTop`.

Twenty-four off-seasons without games:
- **Starters' rating.** It settles at about 0.675 by season 12 (Stage 33's: about 0.665), from 0.658 as written. That
  comes from selection (the best of 90 each year, the free agents left retiring), not from the class, which stays in
  range.
- **Turnover.** 67–70% of men stay with their team, and a stint that ended lasted 2 seasons at the median (3.0 mean).
- **Pay.** Payrolls run 128–185 under a cap of 187.

## The pocket: its feel, its ways out, and the designed rush (22 December)

From the owner's notes on why a passer cannot escape (docs/GRIDIRON-LEVERAGE-PROPOSAL.md, "Why the passer cannot escape").

| ID | Requirement | Check |
| --- | --- | --- |
| GK-17b (fixed) | **A designed rush goes through its gap**: to his gap's width a yard and a half past the line, then at the passer. It had stopped at the line, walking an end in along it into the tackle's set. | Report |
| PE-1 | **The ways out of the pocket**: six, each a path. Forward left and right go up into the pocket either side of the rush. Out the side goes left or right. Back and round rolls out the back, left or right. Each is open when he gets to every yard of it before any man after him (the lane test's race). He takes the most open; out of the pocket he keeps the one he is on while it holds. He runs only through a lane to the line (GM-13l). With no way open he stays in the pocket. | Auto · Report |
| PE-2 | **The pocket's feel is a read** (the `feel` table: his reading against the situation). It covers each man coming at him, free or driving his block back at him, in an area round him wider than his reach: `feelBase` yards past the rusher's reach, plus up to `feelArc` more by his reading's speed and technique. Some passers hear it coming. Read in time, he steps up from an edge rush, slides along the pocket away from it, gets out by the best way open, or hangs in on his read. Read late, he does it a beat later; misread, he does nothing. Once a man. The duress matchup (GM-13g) stays at its own range, and a pressure (GS-9) is still a man on him. | Auto · Report |
| PE-3 | **A rusher in a block is in the race from when he can get off it** (his recovery), not as a free man. | Report |

## A call is worth what it nets (23 December)

From the owner's direction (docs/GRIDIRON-CALLING-PROPOSAL.md). GK-46 (the kind of play in a fixed order, its gates
"beaten" and "failing") is retired; GK-46b (a plain drop-back is three steps at most when the run or the blitz is
expected) and GK-48 (the crossed-out sheet) stay.

| ID | Requirement | Check |
| --- | --- | --- |
| CI-1 | **What a snap nets, read off the field's levels**: a turnover, a loss, an incremental gain (short of the line to gain), a chunk (the line to gain or past it), a shot (to where the deepest man played at the snap, or past it). | Auto |
| CI-2 | **A play's record is its outcomes**: for each level, its snaps, yards, the seconds the plays ran and how often the clock ran on after. Kept against each defensive family and down-and-distance class, from practice and today, for both staffs (the defence's records are the offence's outcomes against its calls). | Auto |
| CI-3 | **A play's worth is the win chance it is expected to add**: its record played from the game as it stands (down, distance, spot, margin, seconds left, home) through the EP and WP models, the clock taking its runoff on the snaps it ran on after; with few reps, over a prior (the kind of play's record here, moved by the men it is for, the week's grade and the call table's word, read on what making the down is worth here). The defence's worth of a call is the win chance it takes off. | Auto |
| CI-4 | **No kind of play is ordered**: the sheet is the plays worth most, run or pass. The defence expects what the league's book has for the situation in that personnel, moved by film and today. | Auto |
| CI-5 | **A staff weighs what a call nets by its nerve** (its aggression): the spread of a call's win chance counts for it with a bold staff and against it with a careful one (`callNerve`). | Report |

## Kicks are snaps (24 December)

From the owner's direction (docs/GRIDIRON-KICKS-PROPOSAL.md, agreed 24 December): every field goal, try kick, punt and
kickoff is played by the play engine from the snap (or the tee), on football's rules for the kicking game, with no
mechanism of its own and nothing random. The owner's answers: each bounce is the ball's spin against the ground
(generally a bad bounce, but it varies: a table, `bounce`); no wind yet; snapping is in the passing family (a centre an
ordinary passer at it, the long snapper a good one, and the long snapper snaps for the punt and the kicks); the six-a-side
overload rule is not code. These supersede the formula parts of GR-2c, GR-12, GR-14, GR-14a, GR-14b, GR-14c and GM-19:
the gunners' gap, the timing formula for the block, the returner's read error, the spin and the rolls are now the
engine's play, and the return starts with every man where the kick left him.

| ID | Requirement | Check |
| --- | --- | --- |
| KP-1 | **A kick is a snap.** Every field goal, try kick, punt and kickoff is played by the play engine: its formation, each man's job and path, his PAST, a matchup from its table whenever he meets someone, and the engine's movement and contact rules. Nothing about a kick is decided outside the play, and nothing in it is random (MX-3, MX-22). The pieces in the table above go. | Auto |
| KP-2 | **The kicking units as football lines them up**: the punt formations of the special teams book (GK-35: the spread with its protector, the shield, the rugby punt, max protect backed up) and the field goal and try's line, wings, holder and kicker, each place filled from the depth chart as any package is (GK-31). The block and return units the same, by their calls. | Auto |
| KP-3 | **The rules of the formation and the release**, above: only the ends go before the kick; the rest block until it is away and then cover; no defender lines up over the snapper; no leaping. | Auto |
| KP-4 | **The operation is men's motions.** The long snap is the snapper's throw to a target (his passing, MX-2: snapping is in the passing family, against the snap as a prop: its distance) and the take is the punter's or holder's catch, as any throw and catch are; the get-off and the kick are the kicker's motion, timed by his PAST. A low or wide snap, a fumbled take or a slow get-off costs the time it costs, and a block can come from that. | Auto · Report |
| KP-5 | **The protection is pass protection and the rush is the pass rush**: the same blocking jobs (the zone set back, the gap set, the wings hinging, the protector picking up the man free) and the same pass-rush tables, the rushers by the block call (up the middle, off the edge, all out) and their designed paths as a defence's designed rush is (GK-17b). | Auto · Report |
| KP-6 | **A block is a hand in the ball's path.** A rusher who gets there goes for the spot the ball will pass (a prop where the kick leaves the foot, its height by where that kick goes). Only a man whose reach (his body, his arms, his spring) is in the path as the ball passes has a matchup for it (`blockKick`, without the leap). Won, the kick is blocked and is a loose ball (KP-11) going where the hand sent it; nobody there, the kick is not touched. A rusher into the kicker draws a flag only if an official sees it (GR-10, MX-22). | Auto · Report |
| KP-7 | **The kick goes where the kicker's matchup sends it**: his kicking against the kick as a prop (MX-30: the distance, the angle, the snap and hold he got) sets its direction, height and length (MX-11: an outcome is an action), and the ball then flies as any ball does. A field goal is good when its path goes between the posts and over the bar. A punt and a kickoff come down where their flight takes them. | Auto · Report |
| KP-8 | **Coverage is men chasing a ball and a man.** The gunners' release against their jammers is a release matchup (as a receiver's off the press), then they chase where the ball is coming down and the man under it. The rest release when the ball is away and cover down their lanes (the chasing job toward the returner, each keeping his lane), the punter last. | Auto |
| KP-9 | **The returner reads it and decides** (MX-5, and a man's own call by what he sees): his reading against the kick for where it comes down, then by what he really sees there (the cover's distance and pace, the spot against his 10 and the end zone) he fair catches, lets it go, or catches it and runs. The catch is his catching against the ball (its hang and spin), and a loss is a muff. | Auto · Report |
| KP-10 | **The return is the same play carried on**: from the catch, every man where the play has him, the return's design as its blockers' paths (middle, a wall, the reverse), run blocking against the cover getting off blocks, tackles as everywhere (GM-19). | Auto · Report |
| KP-11 | **A ball on the grass is a loose ball**: a punt let go, an onside kick, a blocked kick, a muff. It moves as the engine moves a loose ball, from its speed and spin, and the men go for it by their jobs; men arriving together are one matchup (MX-19). The rules above say who may advance it, what downing it near the goal line does, and when it is a touchback. | Auto · Report |
| KP-12 | **The kickoff in the same engine**: GR-2's lines, nobody on the cover moving until the ball lands or is touched in the landing zone, and the return from there (KP-10). The onside kick is a ball kicked to bounce (KP-7, KP-11) and the two lines going for it, the hands team as the return's call. The touchback read stays GR-2c. | Auto · Report |
| KP-13 | **Fakes from the formation**: the fake run and pass (GK-35) are today offensive plays from a shotgun set, run by the kicking unit. They start from the kicking formation itself instead, so before the snap a fake looks the same as the kick, and the defence's read of it is the read it makes on any play. | Auto |
| KP-14 | **The calls feed it as now**: the fourth-down decision, the special teams calls (GK-35), the punt's aim (GK-36) and the return's call are made as now. They now act through the men (where the punter aims, which way the wall sets, who rushes) and not through formulas. | Auto |
| KP-15 | **The picture draws the record**: the kicking scenes go; every man is where the engine had him, in the same poses, the same weight and the same cameras as any play (AN-49, WN-12). | Lab |
| KP-16 | **Measured, not tuned to targets**: the report prints field goals made by distance, blocks a game, punts' gross and net yards and hang time, fair catches, return yards, touchbacks and the kickoff's spots before and after, with the NFL's as a signal. Anything off is moved by the tables and the levers (MX-12), never by an odds term. | Report |

**As built.** The kick play (js/sport/gridsim.js, `ctx.kicking`) has its own formation and jobs over the snap's
engine: the protection and the rush are pass protection and the pass rush (`passrush`), the gunners' release is the
press (`mirror`) and the vise rides them down the field, the long snap is the snapper's passing against the snap
(`snap`), the take the punter's or holder's hands (`hands`), the kick the kicker's matchup (`kick`, `fieldGoal`) setting
the ball's launch, the block a rusher's reach in its path (`blockKick`, the leap gone: *Push*), the returner's read
(`kickRead`), his catch (`catchKick`), and every bounce (`bounce`, the loose ball's too). When the receiving side has the
ball the return (GM-19) carries on from where everyone is. The channel draws kicks from the engine's record (the
scripted kick scenes are gone). The fair catch's lever `fcGap` is 3 yards: the gap is now the cover's real distance from
where the ball comes down, not a formula's (it was 7 for the formula).

**Measured** (24 test games on the local teams, the same seeds through the old code and the new; the NFL's 2024
regular season as a signal, not a target, from NFL.com's team special-teams tables):

| | Old (formulas) | New (the engine) | NFL 2024 |
| --- | --- | --- | --- |
| Field goals 20–29 / 30–39 / 40–49 / 50+ | 100 / 90 / 88 / 75% | 100 / 91 / 86 / 61% | 97 / 94 / 77 / 72% |
| Extra points | 93% | 96% | about 96% |
| Punts returned / fair caught | 39 / 29% | 41 / 51% | 43 / 28% |
| Punts downed / out of bounds / touchback | 18 / 10 / 2% | 2 / 1 / 4% | 12 / 10 / 8% |
| Gross / net punt | 49.1 / 44.8 | 45.8 / 42.3 | 47.5 / 41.8 |
| Blocks a game (punts and field goals) | 0.33 | 0.04 | 0.11 (12 punts and 18 field goals in 272 games) |
| Kickoffs returned / touchbacks | 74 / 23% | 82 / 17% | 78% returned (2025, first four weeks) |
| Onside kicks recovered | 2 of 2 | 0 of 7 | GR-2a: about one in five |

Off the NFL now, to be read in a forward run before anything moves: too many fair catches and too few punts let go
(downed or out of bounds), the gunners getting there with the ball; and the onside kick, which the hands team
standing ten yards off nearly always gets to first.


## Interpretations to confirm

1. **Teams**: twelve teams of mixed animals, each with a Beast Racing beast for a mascot. Which team has which beast
   was my pick; say if any should change, or if a team should be one animal.
2. **The faceoff**: the two calls (six plays against five defences) and then the one-on-ones of the play. The read
   table (GR-5) is mine; the tuner has every weight.
3. **The kickoff**: the 2026 rules as you gave them (the landing zone, no fair catch there, touchback to the 35, short
   or out of bounds to the 40). A kick into the end zone is always a touchback (the returner never brings it out).
4. **Overtime**: a 10:00 period, both sides get the ball, then sudden death; still level after it, a tie (GR-19a).
5. **The clock**: as you gave it, an out-of-bounds run stops the clock until the next snap all game (the real rule
   restarts it on the referee's signal outside the last two minutes of the first half and five of the second).
6. **Two-point tries**: a side goes for two by a short chart (behind by 2, 5, 9, 10 or 12 late, or by its
   aggression).
7. **Half time**: the fan field goal from the 25-yard line (a 35-yard kick), and the race the length of the home
   sideline: the fan, a mascot in a costume of the home team's beast, and that beast itself. The beast usually wins.
8. **Bets**: win, by 7, by 14, and the spread. Say if a total (over/under points) should be there.
9. **Helmets**: old school dark leather for both sides (shade for the light side, the darkest tone for the dark side),
   the side told apart by the strip down the middle (white, or a hint); the face (snout, beak) left out in front. No
   face masks.

10. **Breaks** (BC-26): the game waits for every break, as you said; the windows are yours (injuries, after punt
    returns, after scores, timeouts, the two-minute warning) plus the ends of the first and third quarters. To keep a
    game from being a break every few plays, a window is taken only when about three and a half minutes of it have aired
    since the last break (the injury, the warning and a quarter's end after a minute and a half); about 8 breaks a game.
    Say if you want more of them (closer to a real broadcast's 20) or fewer.
11. **Injuries carried between games**: an injury for weeks is recorded with the game (how many weeks) but the next game
    does not know of it yet; the league would need to keep each team's injured list. Say if it should.
12. **The other sports' breaks**: the break manager (BC-26, `tvBreaks` in sport/teamgame.js) is shared, but Kickball's
    and DribbleHoops' breaks were left as their own requirements have them (KB-20: one at each change of sides; DribbleHoops'
    timeouts and quarters), short and frequent. Say if they should move onto it (whole breaks, spaced) too.

13. **Moving and ground** (GM-1, GM-3): top speed in a line runs from about 4.6 to 9.2 yards a second by speed;
    getting up to it by speed, turning by agility; technique lifts the three by up to a third of what they lack. A
    shoot's ground is under a yard; a man is free once he is out of the holder's reach (GM-31: by the holder's body and arms,
    not a figure for everyone).
14. **The skills** (MX-2, replacing the ten matchup types): each player has power, agility, speed and technique in
    each of the ten skills (carrying, chasing, tackling, blocking, passing, catching, defending, running, reading,
    kicking), made from his body (power from strength, agility and speed from his own) blended with his trade number
    in that skill (hands for catching, blocking for blocking, rush or coverage for defending by position group, and so
    on; technique leans most on the trade), times how much his position trains the skill, with his own spread. In a
    matchup each man brings the skill he is using right then (the carrier carrying, a blocker blocking, the passer
    reading before the throw and passing at it). Say if a skill should come from other numbers.
15. **Who joins a matchup** (GM-5): blockers on a run double the man in front of the spare one and the second comes off
    to the second level after half a second; a free protector helps the nearest single block; a second and third
    tackler join a wrapped-up runner; a second rusher joins the one on the quarterback. Coverage does not double a
    receiver yet (a second defender plays the ball when it arrives instead).
16. **What the engine costs**: a game now takes about a tenth of a second to play out (every snap moves all twenty-two men through it
    and plays out every meeting), against a few milliseconds before. The league's games and the odds' sampling use it as
    well; say if that is ever felt as a pause.

## As built: the numbers the report shows

With the tuner's defaults, 300 games (`npm run report:gridiron 300`), every snap and return played by the matchups
(Stage 23) and every call made by the situation (Stage 24), with the checks, the hot reads, the help, the spikes and the last plays (GK-7 … GK-9, GM-22, GM-23): 42 points a game; a side runs about 58 plays for 316 yards
(188 passing, 129 rushing), 15 first downs, converts 4.8 of 14 third downs, scores 2.4 touchdowns and 1.3 field goals
(of 1.6 tried), punts 5.7 times, turns it over 1.3 times, is sacked 1.9 times and draws about 2.7 flags for 18 yards.
Runs go for 4.8 yards a carry (the middle carry 3 or 4; about 37% gain 3 to 5, 10% 10 or more). By the situation: 1st and
10 or less is a pass about a third of the time, 1st and 15 four times in five; 2nd and 7 or less a third, 2nd and 10 or
more three in four; 3rd and 1 one in five, 3rd and 3 or more four in five; the last five minutes, a side 9 or more
behind passes four times in five, one 9 or more ahead one time in four. 8% of games go to overtime; a margin of 7 or
more in 65%, of 14 or more in 30%. A game takes about a tenth of a second to play out. After GM-24 … GM-26 (60 games, `game.mjs`): about 45 points a game, 61% completions at 7.7 yards an attempt, 16 first
downs and 37% on third down a side; deep shots against a zone still come out a little rich (about 14 yards a throw).
After GM-28 and the game at the line (GK-10, GK-11; 60 games): about 55 points a game on some 60 plays a side (the snap in the play clock's last seconds, and the no huddle for a side going nowhere), 56% completions at 8.3 yards an attempt, interceptions about 3% of throws, 16 first downs and a third of third downs a side; at the line a shift on about half the snaps, a man in motion on two in five, a check by the passer on one in four and the defence checking back on about a quarter. Still to tune: first downs short of football's 20, and the scoring rich.

The odds are calibrated (`node tools/calibrate-book.mjs 800 gridiron`): a side played at strength 0.5 wins about 87%.

## Not built yet

- KP-13: the fakes (GK-35) are still snaps from a shotgun set run by the kicking unit, not plays from the kicking
  formation itself.
- The players' numbers on the jerseys show on the close cameras only as the name card's number; on the bodies they are
  too small to draw at the main camera's distance (GT-1).
- The cheerleaders (GF-5) are a row in front of the home stands, not separate figures.
- No season numbers per player on the introductions' cards yet (the props have them: docs/BOOK.md BK-19), and no post-game player of the game sheet
  beyond the box score (GB-12).
- The equipment staff and the camera crew (GF-4) are in the sideline crowd, not their own figures.

