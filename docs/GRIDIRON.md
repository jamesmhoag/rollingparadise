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
| GF-5 | **The stadium**: stands round all four sides, full. The home crowd fills it but for the visitors' block behind their bench; the cheerleaders in front of the home stands; the mascot on the home sideline. **The crowd belongs to its stand**: far off, where a seat is smaller than a pixel, the crowd is a speckle of its people's tones fixed to the stand (cells about a pixel across, by how much stand a pixel covers), so it moves with the stand as the camera does and never crawls across the screen. | Lab |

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
| GR-3 | **The offence's call**: before each snap, with the **40-second play clock** running, the play caller (the head coach or the offensive coordinator, in the quarterback's helmet through the headset) picks a play; the quarterback calls it in the huddle, they break, line up **under centre or in the shotgun**, he reads the defence and may change it (GK-7), calls **hike**. The plays: **inside run**, **outside run**, **quick pass**, **deep pass**, **screen**, **play action**. The call leans to **down and distance** (third and long passes; third and short runs), the score and the clock (behind late: passes and the sideline), and the team's own lean (GT-2), never always the same. | Auto · Report |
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
| GR-18 | **Timeouts**: three a side a half. Taken by the head coach to **stop the clock** late (behind, on defence, or to save time on offence), to **ice the kicker**, or **to get out of a play** that will not work once they see the defence line up (the call is then made again). | Auto · Report |
| GR-19 | **Overtime**, level after four quarters: a 10:00 period; both sides get the ball once (a touchdown on the first possession can be answered), then the next score wins. Still level, another. | Auto |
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
way, and what makes it different is the context: which of the ten matchup types each man brings to it, how many are on
each side, where on the field it is and what getting past means there. The yards, the sacks, the picks and the tackles
are what the matchups make, and the picture shows the players where the play put them (`js/sport/gridsim.js`).

### The four, moving and meeting

| ID | Requirement | Check |
| --- | --- | --- |
| GM-1 | **Power, speed, agility and technique**, every player's own. **Speed** is how fast he goes in a line and how quickly he gets up to it: run one way long enough and it is all speed. **Agility** is how quickly he changes direction: cutting, shuffling across, turning with a man; a quick man turns at once, a slow one swings round wide, and a quick man makes one who cannot turn with him miss before they ever meet. **Power** is how much ground he holds. **Technique** is the little things: it lifts his power, speed and agility toward what a better man would show, so good technique makes up for what the body lacks. And every player has a number in each of the ten **matchup types**: the offence's **ball carrying**, **passing**, **route running**, **pass protection** and **run blocking**; the defence's **tackling**, **pass rushing**, **route covering**, **pushing the pocket** and **getting off blocks** (made of his numbers and how much his position trains each; the offence is better at its own, the defence at its; anyone can be in any). In a matchup a man's number for a move is the move's number times his number in the type he brings to it. | Auto |
| GM-2 | **A shoot** is played as Prize Packing's is (Stage 2): the **aggressors pick a move** and the **readers guess** it at once. Each picks by their own numbers (a man with no power seldom tries power; a reader guesses toward what the aggressor is good at, his technique sharpening the guess). **Read wrong**: the move goes through **only if the aggressors' number in it beats the readers'** (by a roll weighted to the gap); else it is lost. **Read right**: the readers **hold** it, or, one on one, now and then **reverse** it through the **opposite** move: technique is answered by speed and speed by technique, power by agility and agility by power. | Auto |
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
| GM-21 | **Aggressive or elusive**, offence and defence alike: an aggressive man does not avoid a matchup on the way to where he is going (he takes on the blocker, runs at the tackler, bull rushes); an elusive one goes round it (round the block, round the double team, wide of the tackler, round the protector) if he is quicker than the other man can turn, and less easily if the other man has come for him. Neither is always the better: an elusive man who cannot get round still has to win the matchup, and the long way round is longer. Each man is one or the other by his position, his agility against his power, and himself; in a matchup the aggressive lean to power, the elusive to agility and speed. | Auto · Report |
| GM-22 | **Help and the green dog**: the deep safety on the side of the offence's best receiver (by his route running) usually **shades over him**, taking him first when he comes into the deep area (double coverage: his man under, the safety over; the other side thinner). A defender in **man coverage whose man stays in to block** (a back or tight end in protection) may read it and **come after the passer himself** (the green dog); on a screen, where the line lets the rush through, nearly always. A man-coverage defender whose man comes at him to block (a receiver on a screen or a run) stays over the top of him and is run off with him, rather than running up into him. | Auto · Report |
| GM-23 | **The hot read**: against a blitz the passer who sees it coming (his passing against the disguise) throws early: his first read breaks off short (a slant) into the space the blitzer left, and the ball comes out before the extra man gets home. | Auto · Report |
| GM-24 | **A hat on top, the edges kept, the backers spread**: a deep defender bails as the play goes and keeps a cushion over the deepest receiver in his half of the field (the whole of it, if he is the only one deep), whoever is deepest there, so the deep routes push the coverage back and open the ground underneath. In a zone the outside backers take the curl and flat areas well out from the ball (about eleven yards either side) and the middle backer the hook, rather than three in the middle. On a run round the end the corner and the outside backer on that side stay outside the runner (an angle from the outside in) until they are on him, turning him back inside; past the line, the sideline keeps the edge. | Auto · Report |
| GM-25 | **The ball is the target**: once it is thrown the ball goes where it was thrown, it does not follow the receiver: he goes to it (whatever he was doing), and if he has to slow up, wait or come back for it the cover gets there. The cover reads the passer at a distance (his eyes, his shoulders, the ball coming out: his passing against the man's covering): read, the man breaks as the ball leaves the hand to where it is going; looked off, he breaks a beat late; else he breaks when he sees it in the air. A receiver short of where even a good throw comes down has to beat the throw to it. **At the catch point** the cover is the aggressor (one man, or two: a double): won by the cover, he is at the ball first and his catch is a second shoot (GM-28): won, a pick, else the pass is defensed; held, the catch is made and he is hit as it comes in; nothing in it, the catch with the cover on him; turned round by the receiver, the catch and the man beaten. In a zone an underneath man carries a vertical out of his area up to the deep help unless someone comes in under him. | Auto · Report |
| GM-26 | **Each at the pace his job wants**: the ball carrier, a rush, a route, a pursuit, the man the ball is thrown to and anyone chasing the ball go flat out; a zone man with nobody in his area, a man sat where he should be, and after the throw the passer and the receivers it is not to move by how far they have to go, easing as they get there (tuner *Easing*), each a man of his own pace. | Auto |
| GM-27 | **The ball as a ball, thrown and loose**: a pass is thrown to where the receiver will be (along the rest of his route at his pace, on past its end on a vertical) and is in the air as long as the distance takes; its arc is gravity's, as high as its time in the air makes it. Where it comes down against the receiver is what decides the catch: on him, the catch (or the cover at the catch point, GM-25); **off him** (deeper, shorter, or to one side), the side it is off to may be a defender's: a defender on that side near where it comes down **turns from covering to catching**, his catch against the receiver making a play on it in defence (a shoot, GM-28); with nobody on that side, the receiver has to beat the throw to it (GM-14). **A loose ball** (a fumble) goes as a football does on grass: in the air under gravity, then off the ground at an angle (its points), lower each bounce, skidding and rolling to a stop; nobody can pick it up while it is bouncing high, and out of bounds it is dead. **An incompletion** comes down the same way, rolls to a stop, and the nearer sideline judge jogs over and picks it up. | Auto · Lab |
| GM-28 | **Outcomes are shoots, not odds**: every step of a pass is a shoot between the men in it, and a harder catch is just more shoots to win; there is no on-target rate, pick rate, drop rate or caught-and-hit rate to tune. **The throw**: the passer's placement (his move: out in front, speed; at the body, power; inside, agility; outside, technique) against the receiver expecting it. Read: on the money; turned round: thrown him open, away from the cover; not read and the throw won: a good ball all the same; **nothing in it** (the common miss, the even roll): it is off him the way the placement went (over him, short of him, inside, outside) by the ground he makes in the part of the air time it was out by, so a deep ball misses by more. Hurried (a man within reach), first the rush against his passing: lost, it is off, any way. **Off him with a defender on that side**: the receiver going back for it against the defender reading it: won, he is there first and still has to make the adjustment; nothing in it, it falls between them; read, the defender knocks it away; turned round, the defender has gone from covering to catching, a pick. **The adjustment** (nobody there, or he beat the man to it): his route running against the throw: won or nothing in it, he gets there if his move covers the ground; read, it beats him to the grass; turned round, it comes off his hands, up for a man near. **A defender's catch** (at the catch point, off a tip, under a heave) is always two shoots won: getting to the ball, then his catch against the man it was meant for. Measured (60 matches): about a third of throws off target before the adjustments, completions 59%, interceptions about 3% of throws. | Auto · Report |
| GM-18 | **The picture plays the play**: every player is drawn where the engine had him, every tenth of a second, in the pose of what he was doing (in his stance, driving, engaged and leaning, beaten and turning, running, cutting, spinning, diving, wrapped, on the ground), so what is seen is what happened. | Auto · Lab |

## Stage 24 — The situation

Both sides read the situation before every snap. **The offence controls the clock; the defence controls the down and
distance.** What either calls, and how its players play the snap, follows from the down and distance, the field, the
score and the time (`situ()` in js/sport/gridiron.js).

| ID | Requirement | Check |
| --- | --- | --- |
| GK-1 | The offence's call (GR-3) is a **run or a pass by the situation's lean**, then which: deep where the field gives it room, short and sure where a first down matters more than a big play, runs where the field is short. **Play action** where a run is expected; a **screen** where the rush is coming; a **draw** (an inside run that looks like a pass, the handoff late, the rush gone by) on a passing down. A defence playing the situation is open to the play that goes against it. | Auto · Report |
| GK-2 | **Down and distance**: 1st down, a run at 10 or less to go, a pass at 15 or more; 2nd, a run at 7 or less, a pass at 10 or more; 3rd, a run at 1, a pass at 3 or more; in between, a balance. 4th: a punt (or a field goal in range) unless the situation weighs toward a play (GR-8), then as 3rd. | Auto · Report |
| GK-3 | **The field**: on its own goal line the offence runs for breathing room (no deep shots, and a punt from there gives the punter no room: he kicks sooner, the rush is on him sooner, and a block there is in the end zone, a touchdown or a safety); from its 10 to its 40 passing is a good option, deep too (the defence has to respect it, the punt is safe); around midfield the passing is short and sure, to get into field-goal range; past the other 40, and in the red zone, more runs. | Auto · Report |
| GK-4 | **The score**: behind by the margin, the offence passes at a high rate; a big lead, it runs a lot more. Third and long for an offence that does not need to press (13 or more ahead, and not an aggressive team) is conceded: a run and a punt rather than a pass into a defence pinning its ears back. | Auto · Report |
| GK-5 | **The defence controls the down and distance**: expecting a pass, it pins its ears back (zone behind, the blitz); expecting a run, it stacks the box; at the goal line, the box and man; ahead late, it keeps everything in front (prevent: deep zones, no big play, no first down); behind late, everyone up. | Auto · Report |
| GK-6 | **The time**: ahead late, the offence runs, **stays in bounds**, bleeds the play clock and goes for first downs, and its defence keeps the other side in bounds and in front. Behind late, the offence goes deep and **gets out of bounds** (a runner goes for the sideline rather than into a tackle), hurries, and uses its timeouts after a big first down or to set up the winning field goal; its defence goes for the ball (strips), pushes runners out, and keeps the runs short so a conversion is harder. | Auto · Report |
| GK-7 | **The check at the line** (GR-3): the passer reads the defence as they line up, and a call that will not work against it (the read table, GR-5) he changes, by his passing: mostly a run for a run and a pass for a pass (the down and distance still count), always to one that reads better. The defence sometimes checks again to meet the new call. The broadcast calls it on the line-up (*Hale checks out of it at the line*), the passer up out of his stance pointing. | Auto · Lab |
| GK-8 | **The spike**: a side chasing the clock late (behind, or the end of the half) with the clock running and no timeout left, on first or second down, snaps it and throws it straight into the ground: an incompletion, the down spent, the clock stopped. | Auto · Lab |
| GK-9 | **The last play of a half** (a few seconds left): in field-goal range, the kick on any down (to win, to tie, or for three at the half); out of range and needing a touchdown (or at the half with nothing to lose), **the heave**: everyone to the end zone, the prevent sitting back on the goal line, one long throw up for grabs among them. The nearest receiver goes up for it against whoever is round him, and every other defender under it has his own go at batting it down: from midfield it is a long shot, scored a few times in a hundred. | Auto · Report · Lab |

## Stage 22 — The broadcast

| ID | Requirement | Check |
| --- | --- | --- |
| GB-1 | **The main camera**: high in the home stands at the 50, looking across the field, and **following the ball loosely** (as DribbleHoops' DB-1): where it looks along the field trails the ball (where the ball has been over the last second and a bit, averaged) with **give either side** (*7 yards*) before it is pulled along, so a handoff or a short pass does not move the picture and a run up the field does; across the field it aims at the ball the same way, so a play by the far sideline sits in the middle of the picture, not under the score bar. It follows the ball **all the way to the pylon and into the end zone's back corners**, opening out a little there so the sideline and the end line both stay in the picture. Between plays it rests on the line of scrimmage. Never a jolt: no frame jumps but a cut. | Auto · Lab |
| GB-2 | **Between plays**, the director cuts: **the huddle** (the quarterback calling it, the others bent in round him), **the sideline** (the play caller on his headset, the coordinator with the call sheet over his mouth), then back to the main camera as they **line up** (the line down in its stance, the quarterback under centre or in the shotgun, the receivers split out, the defence across from them, the safeties deep), the quarterback calling it, the **hike**. | Auto (order) · Lab |
| GB-3 | **The play on screen**: every play is shown **to its end** (the run, the return, the ball on the ground, and a moment after). Everyone moves as the play is called: the line drives or drops, the back takes the handoff and finds the hole, the receivers run their routes, the defence closes; the ball carrier's path is the one the conflicts made. Each runner's stride turns over with **the distance he has come**, never the clock, so the legs never jump when the pace changes; slow, he walks; still, he stands. **The tackle**: the man who makes it closes, launches the last stride off his feet, wraps the runner and the two go down together (the runner tumbling over, then flat on the grass, the tackler on top of him), the nearest two piling in; up on a knee a couple of seconds later. A missed tackle leaves its man on the grass or grasping. **A score is run in**: the scorer carries on into the end zone at the pace he crossed the line, the chasers with him, and only then the arms go up; with a man on him as he gets there he dives over the line. **A gang tackle or a gang sack** goes down as one pile: everyone who had him dives in on him together. **The ball** is a ball: a long leather shape with its laces along one side, in a dark edge, never smaller than a few pixels; **thrown, it spirals** (its point along its flight, the laces round and round); **kicked or punted, it turns end over end**; carried, it lies along the forearm; down, on its side; on the tee, stood up. It is drawn **in its place among the players**, not over them; in the air it grows with its height as it comes up toward the lens and throws a shadow on the grass, so a pass's arc reads. **The man with it carries it**: one arm tucked across his chest with the ball in its hand (the passer before the throw, the runner, the catcher, whoever picked it up), so a man running with the ball looks it against a man running without it. The call names the tackler (*Bruno for 6, brought down by Rook*; *Big hit!* for a loss). | Auto (paths, every play to its end) · Lab |
| GB-4 | **Replays** after most plays that matter (a gain of 15 or more, a score, a sack, a turnover, a big hit, a fourth down), marked Replay, from **the end zone camera** (behind the end line, up high, looking up the field, sliding across with the ball as far as the pylons and wide enough to keep the back corner and the sideline in the picture) while the sides get back to the huddle. | Auto (order) · Lab |
| GB-5 | **The kicks**: the kickoff from the main camera, wide, the two lines and the landing zone; a field goal and the extra point from behind the holder, the ball up through the uprights (or wide); a punt from the main camera, wide, following the ball down the field. The kickoff ball stands on its tee until the kicker gets to it. | Lab |
| GB-6 | **Scores**: a touchdown, the crowd up, the scorer's celebration in the end zone with his teammates, the home crowd louder for the home side's; the call; the replay; then the try. A takeaway or a stop on defence: the home crowd up for its side's. | Auto (order) · Lab |
| GB-7 | **The score bar**: the two sides and their scores (the visitors first, as football's are), the quarter and the game clock, **the down and distance** (*3RD & 4*), each side's timeouts left, a dot by the side with the ball, and **the play clock** in its own box at the bar's end, counting down to the snap (lit for the last five). **Both clocks run fluidly**: the huddle and the line-up are the last seconds before the snap, so through them the play clock counts down to its number at the snap and the game clock (when it was running) counts down at the real rate; through a play the game clock runs with it. The clock never runs backwards; it jumps only at a cut. A flag on the play shows *FLAG*. | Auto · Lab |
| GB-8 | **Calls** along the bottom for the moments: the play (*Hale runs it in for the touchdown*, *Sacked by Bruno*, *Intercepted by Dash*, *Fumble! Recovered by …*), the flags (*Holding, offence, 10 yards*), the kicks, the timeouts, the two-minute warning, the end of each quarter. | Auto (messages) · Lab |
| GB-9 | **The pre-game**: a commercial break; the two teams and their records at the home team's stadium; the teams run out; the coin toss at midfield (the captains and the referee, the call, the toss); the opening kickoff. | Auto (order) · Lab |
| GB-10 | **Half time**, in parts with whole breaks between them (BC-26): the teams to the locker rooms (*making corrections*); a break; the announcers at the desk with the first half's numbers and **the fan field goal** (a fan in the home jersey kicks for a prize: good or not); a break; **the mascot race** (a fan against the mascot in its costume and **the live beast it is dressed as**, down the sideline; who wins); then the second half's kickoff. | Auto (order) · Lab |
| GB-16 | **The breaks** (docs/SPORTS-TV.md BC-26): every commercial break is a whole one, the card and three spots, and **the game waits for it**, coming back where it left. Breaks come only in Grid Iron's windows: **after a score** (before the kickoff), **after a punt** is returned, **a timeout**, **an injury** (the man down, the break, then helped off), **the two-minute warning** and **the end of the first and third quarters**; a window is taken only when enough of the game has aired since the last break (tuner *Breaks: at least this apart*, 210 seconds; the injury, the warning and the quarter's end 100), else it goes by. Before the game and in the half-time show, always. No spot twice in a break, nor again until the rest of the reel has aired. | Auto |
| GB-17 | **Between plays, as it passes**: when the same side snaps again and nothing comes between, the time from the end of one play to the next snap is shown as it passes (tuner *Between plays shown*, all of it by default). The play ends and settles (the pile getting up, a man who made a big play celebrating, two who finished in each other's faces giving each other a shove); the offence walks back to its huddle eight yards behind the ball and the defence to its own side, each going round anyone in his way, never through him; on a long wait the director cuts to the callers on the sidelines; the huddle (close); the break, and the walk up to the line, everyone set on his mark; the snap before the play clock runs out. The game clock runs through it all if it was running (a tackle in bounds) and stands if it stopped (an incompletion, out of bounds, a score, a change of possession); the play clock counts down from 40 at the end of the play to the snap. | Auto (the clocks, the order) · Lab |
| GB-18 | **The officials where the crew stands**: the referee (the white cap) ten yards and more behind the quarterback and off to his side, the umpire behind the defensive line, a judge on each sideline on the line of scrimmage and the back judge deep. In the play the sideline judges run along their lines with the ball; when it is down the judge on the nearer side runs in to where it stopped and marks it, an arm out at the spot, so where the ball got is plain to see before the chains decide it. | Lab |
| GB-11 | **The end**: the final whistle, the winners celebrating, the coaches meeting at midfield; the announcers with the result and the numbers; then the post-game show (docs/HIGHLIGHTS.md). | Auto (order) · Lab |
| GB-12 | **The stats** the broadcast keeps (shown at half time and at the end): total yards, passing and rushing, first downs, third-down conversions, turnovers, sacks, penalties and yards, time of possession. | Auto · Lab |
| GB-13 | **The studio show** before a bet, as the other team sports': highlights from games around the league (touchdowns, picks, sacks, long field goals), the announcers at the desk, the commercials, round and round. | Auto · Lab |
| GB-14 | **The crowd** cheers its side's moments: **touchdowns** loudest, then **takeaways**, **defensive stops** (a three and out, a stop on fourth down, a sack) and a long drive; and boos the visitors' and the flags against the home side. | Lab |
| GB-15 | A game runs some 70 minutes on screen (the time between plays shown as it passes, GB-17) with its breaks (about 8 breaks, 5 minutes of them; the clock between plays is not all shown: the huddle, the line-up and every play to its end are; the rest is cut). Nobody has to watch it all: play a table and the ticket settles after it. The length is what the show comes to, **not a requirement** (docs/SPORTS-TV.md): it can run as long as a real broadcast of the sport. | Auto · Report |

## Interpretations to confirm

1. **Teams**: twelve teams of mixed animals, each with a Beast Racing beast for a mascot. Which team has which beast
   was my pick; say if any should change, or if a team should be one animal.
2. **The faceoff**: the two calls (six plays against five defences) and then the one-on-ones of the play. The read
   table (GR-5) is mine; the tuner has every weight.
3. **The kickoff**: the 2026 rules as you gave them (the landing zone, no fair catch there, touchback to the 35, short
   or out of bounds to the 40). A kick into the end zone is always a touchback (the returner never brings it out).
4. **Overtime**: a 10:00 period, both sides get the ball, then sudden death; a game still level after several is
   decided by the next score in another.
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
    shoot's ground is under a yard; a man is free about a yard past or two beside. All in the tuner.
14. **The matchup types** (GM-1): each player's ten are made from his numbers (ball carrying from agility, speed,
    strength and hands; pass protection from blocking, strength and technique; pushing the pocket from rush and
    strength; getting off blocks from rush, strength and technique; and so on) times how much his position trains that
    type (a lineman is fully trained in blocking, a little in carrying; a corner fully in covering, somewhat in
    blocking). An inside rusher (a tackle) rushes with pushing the pocket, an end with pass rushing. Say if a type
    should come from other numbers, or if players should carry their ten as numbers of their own.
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
Still to tune: first downs short of football's 20.

The odds are calibrated (`node tools/calibrate-book.mjs 800 gridiron`): a side played at strength 0.5 wins about 83%.

## Not built yet

- The players' numbers on the jerseys show on the close cameras only as the name card's number; on the bodies they are
  too small to draw at the main camera's distance (GT-1).
- The cheerleaders (GF-5) are a row in front of the home stands, not separate figures.
- No season numbers per player on the introductions' cards yet (the props have them: docs/BOOK.md BK-19), and no post-game player of the game sheet
  beyond the box score (GB-12).
- The equipment staff and the camera crew (GF-4) are in the sideline crowd, not their own figures.
