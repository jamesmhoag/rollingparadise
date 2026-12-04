# Sports Book TVs and Prize Packing

Match monitoring for the Sports Book: a TV per sport on the Book's wall. Every set is on: before a bet each shows what
its sport has on (Prize Packing the studio show of highlights, the desk and commercials; FastCar its qualifying,
docs/FASTCAR.md; Globall, Kickball and DribbleHoops their own studio shows, docs/GLOBALL.md, docs/KICKBALL.md and docs/DRIBBLEHOOPS.md; Beast Racing its paddock
show, docs/BEASTRACE.md; the others a test card); bet,
and the set cuts to the game you bet on. Stay and watch it through, or leave and play a table instead: the game goes on
either way, and a ticket settles when its game ends (on screen, or while you are at the table).

The first game built for the screen is **Prize Packing**, played as Olympic-style wrestling; the second, **FastCar**,
has its own requirements (docs/FASTCAR.md), and so do the third, **Globall** (football, once Xoccer; docs/GLOBALL.md), the fourth, **Kickball** (docs/KICKBALL.md), the fifth, **Beast Racing** (docs/BEASTRACE.md), and the sixth, **DribbleHoops** (basketball; docs/DRIBBLEHOOPS.md). The other sports get the TV and a test card until their games are built.

**How long a broadcast runs does not matter** (every sport, every show on these sets: the studio shows, qualifying,
the paddock, the games). A broadcast may run as long as its real-world counterpart, a two-hour race, a full match
with its build-up and breaks, and should not be cut short to fit the floor. That is the joke and the point: every
game on the Book comes down to what could be faked with a weighted coin flip, and the broadcast round it is as over
the top as the real thing, and then some. Nobody has to watch it all: bet, play a table, and the ticket settles when
the game ends. So no length is a requirement in itself; a sport's own requirements give its pace (how quick the play
looks) and the shape of its show, and where a doc names a length it is what the show comes to, not a limit.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it (`tests/packing.mjs`);
**Lab** means open `tv.html` (the TV lab, served with `npm start`) and look; **Game** means play it in the Sports Book.

## Stage 1 — The screen

| ID | Requirement | Check |
| --- | --- | --- |
| TV-1 | The Sports Book wall holds one TV per sport on offer that floor, labelled with the sport and its line, the bet buttons under it. | Game |
| TV-2 | The TV is a monitor: a bezel around curved glass. Off, the glass is dark with a reflection on it and nothing behind. | Lab: power off |
| TV-3 | Every set on the wall is on before any bet, showing what its sport has on. A set turned on: a CRT switch-on (a line that opens to the full picture), then the picture glows. | Lab: power on · Game |
| TV-4 | The picture runs through a CRT pass: scanlines, a shadow mask, barrel curve, vignette, flicker and bloom. The curve is overscanned so the picture fills the screen to its corners (no dark gaps between the picture and the glass); the status bar sits up off the bottom edge so the curve never trims it. | Lab: toggle CRT |
| TV-5 | A lit screen glows onto the wall around it, in the picture's colour, brighter as the picture brightens. | Lab · Game |
| TV-6 | The scene uses six tones of one green only, light to dark: white, hint of green, tint green, mid green, shade green, black. White and black never reach pure white or black. Every tone is a clear step from the next. | Auto (palette) · Lab |
| TV-11 | **Light.** The six tones are used to light every scene, not just to colour it. Figures: the arm and leg behind the body one tone down (not two); every part fullest at its muscle (upper arm, forearm, thigh, calf), its under edge a tone darker, a sheen along the top of anything black; the near arm throws a line of shadow on the body; close-up heads doubled with their diagonals rounded. Scenes: a shadow under everyone and everything that stands on the ground; light falls off with distance (the hall's back rows, the stand under its roof); surfaces turned from the light are a tone down. Packing: cones of light from the roof, a pool of light on the mat. Globall: the pitch mown in two tones, the main stand's shadow across the far crowd and a slant of the pitch (players who run into it darken). FastCar: a graded sky, haze at the horizon and a second skyline behind the first, faces of cars, walls and buildings lit by one sun, shadows under cars, the bridge, boards and trees. | Auto (tones) · Lab |
| TV-12 | **The athlete** (Prize Packing, Globall, Kickball and DribbleHoops; `js/ui/athlete.js`). The sports are played by an athlete's body, not a stick figure: the same eleven-joint poses are put on a skeleton in three dimensions and clothed in muscle. **Shape**: shoulders over a narrower waist, a chest, buttocks, quads and hamstrings, calves, deltoids, biceps and triceps, forearms, hands and boots, each sized for the sport (a build a sport: Globall's legs carry it, strong but neither chunky nor thin; Kickball's has more in the shoulders, chest and arms; Prize Packing's is a wrestler's, short in the leg and long in the back, a thick neck, heavy shoulders, arms and thighs, in a singlet; DribbleHoops' players each have a body of their own, by their height, position and numbers, on a rig and with moves that are basketball's: `js/ui/hooper.js`, docs/DRIBBLEHOOPS.md DB-23 to DB-28; it is drawn by the same muscle, light and outline). **Rig**: bones keep their length through every pose and every frame between two poses; hands and feet go where the pose asks and the elbows and knees are solved for; a knee folds backward only and never past straight, and no joint closes further than a body's does; a limb the pose draws short is bent toward or away from the camera; a long reach takes the shoulder with it; the shoulders turn against the hips with the swing of the arms and legs; a body stood, knelt or sat is on the ground. **From any side**: the body covers itself as a body does from wherever it is seen (side on, three-quarters, front, back, from above), lit as TV-11 has it; the kit's pattern is on the shirt and turns with it. **Heads in the round** (`js/ui/heads3d.js`): each of the twelve animals built of the same forms as the body, giving its drawing's silhouette side on, and its face, the back of its head or three-quarters of it from anywhere else. Side on, a head is still its drawing. **Head to body**: a drawn head is its own size on a body up to about 45 pixels tall and half as big again on the close-ups' bigger bodies (about 70 pixels), never doubled there: at twice the size it was too big for the body; its eye and dark details are kept at the smaller size. The announcers at their desks keep the first figure for now. | Auto (bones, joints, every side draws; every hold draws) · Lab · `node tools/tv-shots.mjs model globall sheet.png` |
| TV-7 | Without WebGL the TV still plays (the pixel picture scaled up with CSS scanlines). | Lab: `?gl=0` |
| TV-8 | A sport with no game built yet shows a test card, before a bet and after. | Game |
| TV-9 | The match is live: leave the Book and come back and it has moved on by the time you were away. | Game |
| TV-10 | Watch a match to its end and the ticket settles there and then (paid in, or marked lost). Leave, and it settles after your next table as before. Never twice. | Auto · Game |
| TV-13 | **The wall opens at once.** No set's show is made in one piece on the page: the games a show plays out (a studio show's highlights, a game's broadcast, the games between its breaks, the post-game show) are made a game at a time between frames (`js/ui/channels/soon.js`), and kept. A set shows snow until its show is made, its clock running on regardless. The Book's shows are made while you are on its floor, so the wall is usually ready as you walk in. Each game is played once: the one played when the floor opens (for its props) is the one its ticket watches. | Auto (made a game at a time, it draws as made at once) · Game |
| TV-14 | **Smooth pictures.** The sets take their 24 pictures a second at staggered moments, a frame drawing new pictures only while its budget lasts (the longest-waiting first); the glass is redrawn only when its picture or its power changes, and the glow on the wall is relit a few times a second. A show's next game is made in the stretch before its break and joins it only once made, never inside a frame. | Game |
| TV-17 | **Hidden sets draw nothing.** A set scrolled out of view, or in a hidden tab, draws no picture: its clock runs on and its show is stepped about once a second, so it comes back where it would have been (js/ui/tv.js). | Game |

## Stage 2 — Prize Packing rules

A match is a run of **shoots**. One wrestler attacks, the other defends, and at every depth both pick one of the same
four body parts: **waist, leg, head, arm**.

| Depth | Attacker | Defender | Defense right | Defense wrong |
| --- | --- | --- | --- | --- |
| Neutral | Grabs a part | Protects a part | **Blocked**; the wrestlers swap roles (or, broken out through the opposite part, a **reversal**: see below) | **Takedown** into that grip (T1): the attacker scores 2 and is in control |
| T1, in a grip | Goes for a part: the grip and the part make the hold (below) | Reads the part | **Escape**: the attacker scores 2; the escaper attacks next (or a **reversal**) | **The hold goes on** (T2): the attacker scores 2 more |
| T2, in a hold | Works a part to control it ("trying to get the head controlled") | Slips that part | **Escape** ("slips the head and escapes"): the attacker scores 4; the escaper attacks next (or a **reversal**) | **The hold finishes**: its end state, a pin or a submission, fought to the last; the match ends |

The holds, from each grip (row) going for each part (column). *Pin* holds finish with the shoulders down; *sub*
holds finish with a tap.

| Grip ↓ / goes for → | Waist | Arm | Leg | Head |
| --- | --- | --- | --- | --- |
| **Waist** (behind) | Suplex · pin | Armlock behind the back · sub | Ankle lock (from a trip) · sub | Full nelson · sub |
| **Leg** | Lift and slam · pin | Fireman's rack · sub | Leg lift slam · pin | Leg-and-neck crank · pin |
| **Head** | Front lift slam · pin | Half nelson · pin | Cradle · pin | Headlock squeeze · pin |
| **Arm** | Standing arm wrap · sub | Arm bar · sub | Drag and sweep · pin | Headlock throw · pin |

| ID | Requirement | Check |
| --- | --- | --- |
| PP-1 | The same four parts at every depth, each named; sixteen holds, one per grip and part, each finishing as a pin or a submission, placed as in the table. | Auto |
| PP-2 | A right guess at neutral blocks the shoot and the other wrestler attacks next. | Auto |
| PP-3 | A wrong guess at neutral takes them down into the grip picked; a wrong guess in the grip puts on the hold that grip and part make. | Auto |
| PP-4 | Points go to the attacker for what they do, as they do it: a takedown scores 2, a hold put on 2 more. A right guess in a grip or a hold escapes, scores for the attacker (2 from a grip, 4 from a hold), and the escaper attacks next. | Auto |
| PP-5 | Three wrong guesses in a row finish the match by the hold's own end: a pin or a submission. | Auto |
| PP-6 | 3 rounds of 20 shoots. With no finish, the higher score wins. Tied: the higher-value move, then the last to score, then the referee's call. | Auto |
| PP-7 | A lead of the technical-superiority margin ends the match early. | Auto |
| PP-8 | The same seed always plays the same match (watching and not watching agree). | Auto |
| PP-9 | The match is played, not drawn: when the tickets go on, the match its seed plays is the match, and its result is the result. A packer's strength is set so that over many played matches each wins about as often as their real chance (the price, or a coin flip: PK-5). | Auto |
| PP-11 | **Escalating bets** on a packer, each a longer price than the one before: **to win**; **to win by a finish** (a pin or a submission); **to win by a finish in a named round** (1, 2 or 3). The ticket comes in only if every part does. | Auto · Game |
| PP-12 | A bet up the ladder is priced from how often it lands when matches between the two are played (sampled). Nothing is drawn for it: the match is played and the ticket lands or it does not. A bet that would pay even money or less is not offered (the plain win always stands: a coin-flip match pays 1:2). | Auto |
| PP-13 | **Reversals.** A defender who reads the move right breaks out through one of the three other parts (by their own taste; the tuner's *Reversals* weights the opposite one, 1 by default: about one break in three). Through the part opposite the one attacked (head against waist, arm against leg) it is a reversal: the defender turns the move into their own: from a grab or a hold going on (T1, T2), into their grip of that part (T1); from a finish going on (T3), into a hold (T2: the hold their grip makes on the part that was worked). Only the reverser scores, as that takedown is: 2 for a grip, 4 for a hold. The other two ways out are a block or an escape, scored as ever. The reversed packer can't escape the reversal itself, but defends the next shoot with the usual chances: escape, or reverse it back. Every reversal by ID: docs/PACKING-STATES.md sections 6 and 7. | Auto |
| PP-14 | **The fight card.** Prize Packing's game on the Book is a card of bouts, one in each weight class (the tuner's *Bouts*, 5 by default), the main event first (the pair the Book draws, in its class), then the other classes heaviest first. Each bout is two of its class, priced on its own (the win, the ladder, the spread), under its class's header on the board; the props are the main event's. Bet on any bouts, one side a bout, on one ticket or across tickets, as Beast Racing's races; every bout is wrestled from its own seed, each leg settles by its own bout, and every bout counts in the records. The set shows the bouts bet on, one after another (the undercard first, the main event last), each its whole broadcast; the post-game show plays the last of them. | Auto · Game |
| PP-10 | Every number above is in the Gameplay tuner (Build → Tuner → Prize Packing). | Auto (hovers) |

### The packers

Everyone in the building is one of twelve animals: **owl, hog, fox, ant, yak, emu, olm, eel, cod, bat, asp, fly**.
The roster (`js/content/packers.js`, two packers to an animal) gives each packer a name, an animal and a career record.

| ID | Requirement | Check |
| --- | --- | --- |
| PK-1 | Twelve animals, every one with at least one packer; each packer one animal, with a career record. | Auto |
| PK-2 | A Prize Packing game puts up two packers from the roster, never the same animal. | Auto |
| PK-5 | Every packer carries a streak (W3: three straight wins, L2: two straight losses). The odds lean to the better streak, further the wider the gap, so a packer on a losing run pays well; level streaks are priced on the records (wins less losses), more gently. The odds are the House's price only: by default every match is a coin flip (tuner: *How much the odds say who wins*). | Auto |
| PK-6 | The league: whenever a Prize Packing match settles, and on every new floor, everyone else wrestles too, paired at random, but for 2, 4, 6 or 8 who sit it out, so lifetime match counts drift apart. Each of those is a match played, shoot by shoot, like the one on your set: never a result drawn. | Auto |
| PK-3 | Each packer's lifetime record and streak (career plus every match since, the league's and your TVs', kept in this browser across runs) is shown before the match, as it stood when the bet went on. | Auto · Lab |
| PK-4 | A settled match adds a win to the winner's record and a loss to the loser's. | Auto |
| PK-7 | **Weight classes.** Every packer is a human size (5'4"–6'5", 126–281 lb) and in one of five classes by weight: Featherweight (to 145 lb), Welterweight (to 170), Heavyweight (to 205), Super heavyweight (to 245), Ultra heavyweight (to 285); each class an even number of packers, never two of an animal. A match, a league day's pairs and the studio's highlights are always two of one class. The class is on the title card and each packer's close-up card, with their height and weight. | Auto · Lab |

## Stage 3 — The broadcast

| ID | Requirement | Check |
| --- | --- | --- |
| BC-1 | Layers, front to back: the status bar with the announcers' desk on it, turned to face the mat (the callers seen from behind); the front crowd and the front of the platform; the mat with both packers and the referee; the back crowd. | Lab |
| BC-2 | Nothing reads as lewd: a head grab tucks the head under the arm at the shoulder; held round the waist from behind, the defender stays upright, hands on the grip, weight dropped and legs out; holds on the mat are taken from the side. Low resolution and pixelated, but each state reads apart (stance, the 4 grips, the 16 holds and the 16 end states) and it reads as wrestling. A pin's hold is on the mat: a slam goes up through the air and lands, never held in the air. Submissions can be held standing, but lean to the mat. | Auto (a pose for each) · Lab |
| BC-3 | From the bet: a commercial break first, then the match introduced: the clock reads 2:00, both names show; the title card (between the two chairs, never over the packers) gives each packer's animal and lifetime record, and the status line turns over between "Match starts shortly" and the records; the packers sat relaxed in their chairs by their water bottles, their heads clear of every broadcast element. | Auto (order) · Lab |
| BC-4 | Then a close-up of each packer in their chair, one and then the other, with their card (name, animal, record and streak, height and weight: `js/content/packers.js`); then the packers get up, walk out, shake hands and start. | Auto (order) · Lab |
| BC-5 | Nobody is ever still: every actor has a moving idle for every stage (stance, grips, holds, the pin fight, corners, the desk, the stands). | Lab |
| BC-6 | A shoot holds its idle a varied time before it resolves: some quick, some wriggled out. Never the same 10 seconds. | Auto (spread) |
| BC-7 | Transitions between poses animate in a few low-res frames, not a cut. | Lab |
| BC-8 | The referee follows the action and signals takedowns, escapes and blocks; goes down to the shoulders for a pin and slaps the mat, stands in close on a submission and waves it off at the tap; raises the winner's arm: takes the wrist low, then lifts it. Drawn three-quarters on to the camera, so both arms show in every call. | Lab |
| BC-9 | The crowd cheers and the announcers react on takedowns, escapes, and the pin. | Lab |
| BC-10 | The status bar: each packer's name at their edge of the screen (a few pixels in from it, dimmer), their scores inward beside the round and clock in the middle (dark on light: the brightest thing on the bar) (2:00 a round, counting down a shoot at a time); under it the play-by-play, centred: "*Name* executes *grab or hold*", "*Name* escapes *hold*", "*Name* works the *part*", "*Name* slips the *part* and escapes", then "*Name* pins *Name*: *hold*" or "*Name* taps to the *hold*". | Auto (messages) · Lab |
| BC-11 | Between rounds the packers go back to their chairs; at the end, the result and how it was won, the winner's arm raised; then the winner turns square to the front stands, then to the back stands (drawn front on and back on, as broad as side on, lit evenly both sides; the head stays a profile and looks one way along the stands, then the other), pumping both fists together, the arms never over the face; the loser walks back to the chair head down and sits head in hands. | Lab |
| BC-14 | After the handshake the packers back off into a crouched hand fight apart, then close in (sometimes shooting straight off it). Every block or escape is a break in the same rhythm: the defender drives away the way they were struggling, the attacker loses the grip and stumbles, both settle into the crouch apart, and close in again. Nobody stands upright during the match. | Auto · Lab |
| BC-12 | A commercial break before the match and after every round: three ads each, none repeated in a match. | Auto |
| BC-13 | Packers, referee, announcers and crowd all have animal heads, drawn as part of the body (outlined with it, under the near arm), in profile, the packers facing each other; lying down, the head lies with the body; the crowd's are smaller and face either way; the referee and the two announcers are any of the twelve, drawn for each match; both packers wear black singlets, their heads telling them apart, and the second packer's skin a tone down from the first's, so two bodies locked in a hold can be told apart limb by limb. The packers stand about 40 pixels tall on the mat (they were 31), their heads the size they were. Heads are outlined like the bodies (the TV lab can switch to shading instead, for comparison). Each head faces the way its own body does, always; held from behind, the holder's near arm is drawn over the front of the one held. | Auto (cast) · Lab |

| BC-17 | **Breaks with the momentum.** A shoot plays out in order: both pick their play; the attacker's move is acted out to its end (the grab lands; the hold goes on, a slam goes up and lands on the mat; the hold goes deeper) and held there a moment; then the defender's play: held (the next shoot starts in the hold), an escape, or a reversal (BC-21). On an escape the escaper breaks out from that end spot the way their momentum takes them: standing, the way they face (through or past the attacker to the far side, or, held from behind, away forward); spinning out; from the back, a roll over the shoulder their head is on, or a shrimp out along the mat and sit up; face down or on the knees, a sit-out, a stand-up a knee at a time, or a roll (PACKING-STATES E-01..07); from over the shoulder, over and down the far side. When they go past, the sides change and the attacker sprawls on the way they were going; out their own side, the attacker sprawls after them. The escaper ends still going the way they broke, never turned back to face the attacker until they settle apart. The waist grab and the arm grab go round behind (the sides change). Walking back to the chairs, each faces the way they walk, then turns and sits. Which breaks go across: `BREAK_ACROSS` (sport/packing.js), checked against the drawings. Every state and outcome, by ID: docs/PACKING-STATES.md. | Auto · Lab |
| BC-21 | **Reversals on screen.** The move is acted out to its end first, as it would be (the grab lands; the hold goes on, a slam up through the air and down; the hold goes deeper), and held a moment; then the defender turns it from there to the start of their own move (their shot, for a grip; their grip, for a hold) and acts that move out (their slam up and down), as an attack of their own: both come round (each turning through the angles between, never flipped), the reverser up and over the top, into their own grip or hold on the one who was attacking, by one of several ways picked by where they are and where they end up (standing: ducking under the arm, swinging wide round behind, or pivoting the attacker down and round; on the mat: over the top, or bridging up and turning in: PACKING-STATES section 9). The sides stay as they are, unless the reverser's grip goes round behind (waist, arm). The call names the reverser and what they reversed into ("*Name* reverses: Grab head", "*Name* reverses into the Full nelson"); the referee signals the points; a reversal from a grip or a hold is a highlight, and counts in the round's stats. | Auto · Lab |
| BC-22 | **Cutaways while the game stops** (Prize Packing, Globall, Kickball, DribbleHoops, live): when play stops and the game sorts itself out (the ball fetched and thrown back or taken to its spot, the sides walking to their places, the packers back to their marks: each sport's stop beats, `STOPS` in `js/ui/channels/highlights.js`), the broadcast cuts away a moment after the stop and comes back a moment before play starts, the game going on under it. In the cut: an **instant replay** of a big play just made (slowed and framed on it, HL-12), when the sport's own broadcast does not replay it; else a close shot of **fans in the stands**, three in the front row in a side's colours: on their feet, arms up, after their side's score; arms down, fists shaken, *Boo!*, after a foul, a miss or a strikeout against them; clapping otherwise (about one stop in two without a moment). Fans too going into each commercial break and coming back from it. Never over the sport's own replays, cards, desk or stats. | Auto (`tests/highlights.mjs`) · Lab |
| BC-26 | **The breaks are segments** (Grid Iron first; `tvBreaks` in `js/sport/teamgame.js`): a commercial break is a whole one, the card and three spots, never cut short or stitched in pieces, and the game waits for it. A sport's breaks come only in its own **windows** (its stoppages: Grid Iron's after a score, after a punt, a timeout, an injury, the two-minute warning, the end of a quarter), and a window is taken only when enough of the broadcast has aired since the last break; the bigger windows sooner. Breaks before the game and between the parts of a half-time show always run. | Auto |
| BC-27 | **Nothing gets in the way of the picture.** In every sport's broadcast, from the build-up to the end (the cameras of play, the close-ups, the replays, the desk, the highlights), a player, runner or car the picture is about is never hidden by the scenery, a stand, a camera's own post or anything else that isn't another player: hidden behind another player (a pile, a pack, a scrum) is part of the game, and so is a ball behind a body (GB-31, DB-8). A card, a board or a wipe into a break may cover the picture, as it is meant to. FastCar's pictures are about the car the director is on, the rest of the field anywhere on the lap. Checked by `node tools/cams.mjs` (every sport; FastCar's cars all round the lap from every camera: `tools/fastcar-cams.mjs`): each channel notes what it drew (`note()`, HL-12), and the check leaves each one out in turn and draws the picture again; one that changes nothing was hidden, and is put down to another player (left out the one in front, it shows), the broadcast's graphics (drawn clean, it shows), a picture mostly covered at once (a wipe or a card), or else blocked. | Lab (`node tools/cams.mjs all 300 2`) |
| BC-28 | **Each break ends its own way** (Prize Packing). An escape ends where its way out takes it, not in one upright pose for all: out of a standing grip, low and moving away; off the mat (a roll, a shrimp), coming up off a knee; carried over the shoulders (the fireman's rack), a tumble off over the back, head first, rolled out along the mat and up off a knee. The attacker reacts at the same time, losing it: stumbling forward from standing, down on the hands from the mat, dropped to a knee as the weight comes off the shoulders. Both then settle apart about where the break left them. (`escEnd`; PACKING-STATES E-01..08) | Auto · Lab |
| BC-29 | **A grip from behind goes round** (the waist grab, the arm grab). The one grabbed stays where they are, never turned, sinking into their base, while the attacker shoots in low and goes round behind them (behind them on the way, turning through the angles between) and locks it on; the pair is placed on from there until they come apart. | Auto · Lab |
| BC-30 | **The move in full, then the answer.** Every escape and reversal plays the attacker's move out to its end in its own time, as long as it takes when it lands (a grab 0.6 s, a hold going on or deeper 0.8 s, a slam up and down 1.3 s), held there 0.3 s; then the defender's answer to its end, the attacker reacting together with it. The beats run longer to fit. | Auto · Lab |
| BC-22 | **In between.** No pose change is one slide: every blend between postures more than a step apart (on the back or front, low on the mat, on the knees, crouched, standing) goes through the poses between, as a body does: up off the back by sitting up or rolling back over the shoulder, off the front by pushing up, off the knees one knee at a time, and down the same ways; at an even speed through them, longer the more there are; the way picked from the two poses (a roll goes over the shoulder the head is on, toward where the body is going) and the seed, so it varies. Every move, break, reversal, the bell and the arm raised use them. The ways: PACKING-STATES section 8. | Auto · Lab |
| BC-15 | A highlight is any escape from a grip or a hold (T2 and up) and any hold put on or finish (a T2 execution and up): from a moment before the move through its call (the pin or the tap for a finish). | Auto |
| BC-16 | Before a bet, Prize Packing's set shows the studio show, round and round: highlights from other matches around the league (marked Highlights, Replay in place of Live), the two announcers at the studio desk (three-quarters on to the camera, turned to each other, talking with their hands), a commercial break, the desk again, more highlights. A bet cuts it to the match, which opens on its commercials. | Auto (order) · Lab (Studio) · Game |
| BC-18 | **The cameras.** The main camera is wide and side on to the mat (BC-1). **A hold put on** (in a hold, T2) is watched from a closer camera on the same side: the pair half as big again, the mat filling the floor, the crowd soft in the dark beyond, the referee in the picture when he is near. **The finish** cuts closer still (nearly twice the size): the fight on the mat to the last, the referee down at the shoulders slapping the mat for a pin or in close waving it off at the tap; back to the main camera for the arm raised. **A highlight in the studio show** (BC-16) is seen from a camera on the far side of the mat (everything left for right), closer than the main one. On every close camera the score bar and the play-by-play stay up; the announcers' desk and the front crowd are the main camera's only. | Auto (which camera, every hold on each) · Lab |
| BC-19 | **Between rounds**, before the commercials: back at the chairs, a close-up of both packers either side of the round's stats (points, takedowns, holds, escapes each, the match score, who won the round); the two announcers at the studio desk on the round (the round and its winner on the screen behind them; their word on it, then on where the match stands); then the round winner's two best moments in that round again, from the replay camera ("Round *n* highlights"). A round goes to whoever scored more in it (level: the last to score in it; nobody scoring: even). | Auto · Lab |
| BC-19 | **The anchors at the desk** (every sport's studio, the Paradise Sports desk): three-quarters on and turned to the camera, the collar and tie forward; the near arm hangs from the outer shoulder, its elbow at the side and the forearm across onto the desk (the listener's hand taps it); the inner arm comes from the inner shoulder behind the chest and out to the desk, and the one talking gestures to the other with it. | Lab |
| BC-20 | **Highlights, the match highlights and the post-game show** for every sport, before the bet and after the game: docs/HIGHLIGHTS.md (HL-1 … HL-11). | Auto (`tests/highlights.mjs`) · Lab |
| BC-23 | **The broadcast's safe area.** The picture fills the tube to its corners (the glass's curve trims a sliver off the middle of each edge); every sport's broadcast graphics keep their words clear of that: the score bars, the calls, the LIVE and REPLAY tags, the running orders, the bugs, the Slow mo strip, the desk's strip and the cards keep 4 px in from each side and 3 px in from the top and bottom (`SAFE_X`, `SAFE_Y` in `js/ui/pix.js`), the bars themselves running on to the edge behind them; a line too long for the width is cut, a ticker clipped to it. | Lab (`node tools/safe-area.mjs` lists anything written closer; tv.html) |
| BC-24 | **The far camera, the faces at the finish** (Prize Packing). A camera from the back of the hall: the platform small in the middle of the picture, the stands all round it rising into the dark, the lights and the big screen hung over the ring, the tunnels each side and the front rows in shadow under it; it has the entrances, the walk out, the walk back to the chairs, and about a third of the shoots at neutral (`wideShot`). The finish is watched closer: the fight to the last cuts in from the close camera to the two faces (the held one's first) for the middle of it, and the pin or the tap opens on them before cutting out to the referee (`faceShot`); that fight runs longer (3.6 to 5.2 s). **Faces**: the one held, in a hold going on, held, and at the finish, in agony (the eye screwed shut, the brow kinked up, the mouth open, a tear, sweat flying off); the one holding straining (the eye fixed under a brow drawn down hard, the teeth gritted, sweat off the top of the head) (`moodsOf`, `FACES`); at the finish the held one thrashes, hands and feet. | Auto (which shots, who wears which face, every animal's) · Lab |
| BC-25 | **The entrances** (Prize Packing). After the commercials, before the introduction: each packer in turn comes out of their tunnel in a robe (their own colour, belted), down the aisle with a light following, a fist up to the crowd on the way, to their chair, turned and sat; seen from the far camera (BC-24), their card up on the other side of the picture (name, animal, record and streak, weight class, height and weight: BC-4); the call "Here comes *Name*". They keep the robes on in the chairs and for the close-ups, and take them off for the walk out; then the robes hang on the chair backs. | Auto (order, robes) · Lab |

## Stage 4 — The Book's settings

Every number the Book runs on is in Build → Tuner, each with its hover: **Sports Book** (what it pays and takes, its TVs
on each floor, tickets a game), **Sports Book TVs** (which floors each sport is on) and each sport's own section (the
bets it takes past the plain win, and the numbers those bets are named by). `npm test` checks them (`tests/book.mjs`).

| ID | Requirement | Check |
| --- | --- | --- |
| SB-1 | Each sport's TV is on the floors the tuner puts it on, and only those (floors past the fourth as the fourth). | Auto |
| SB-2 | Each floor has as many TVs as the tuner gives it, each a game, never more than that floor's sports; a floor with none says so. | Auto · Game |
| SB-3 | The least stake on a floor is the tuned number times the floor's number squared. | Auto |
| SB-4 | Several tickets on one game (up to the tuned number), any mix of runners and bets: clicked onto the game's slip, each at the stake when it was clicked, and placed together; the same bet twice, more than the limit, or a ticket under the minimum puts none on. Once a game has tickets it takes no more (it is live). At one ticket a game, a price places at once. | Auto · Game |
| SB-5 | The game is simulated from its seed when the tickets go on: the same game whatever tickets are on it, and never steered to any of them. | Auto |
| SB-6 | Each ticket settles by the game as it was played, every winning one paid in, a ticket and a news line each; never twice. | Auto · Game |
| SB-7 | New games (developer mode) hand back every open ticket's stake. | Auto |
| SB-8 | Each bet past the plain win switches on and off in its sport's section; off, it is gone from the board and cannot be placed (still priced, so turning it back on needs nothing more). | Auto |
| SB-9 | The bets' numbers are tuned: FastCar's podium and winnings places, Globall's winning margin, Kickball's two margins in runs, DribbleHoops' two in points. The bets land by them, are priced by them and are named by them on the board ("Top 6", "to win by 3 or more"). | Auto |
| SB-10 | Every one of these settings has a hover. | Auto |

## Interpretations to confirm

These were read one way to get something on screen; each is a tuner number, a table cell or a single line to change.

1. **The clock.** 20 shoots of 10 seconds is 3:20, but the clock was asked to start at 2:00. Each round starts at
   2:00 and each shoot takes 6 clock seconds (round clock ÷ shoots).
2. **Scoring.** Points go to the attacker for the offence, as it happens: 2 for a takedown, 2 more for a hold put on
   (a takedown to danger, 4 in all). An escape also scores for the attacker, for the takedown they held (2 from a grip, 4
   from a hold), with the escaper attacking next.
3. **Decided: pin or submission.** Pins: the suplex, the leg lift slam, the lift and slam, the leg-and-neck crank, the
   headlock squeeze, the half nelson, the cradle, the front lift slam, the drag and sweep, the headlock throw.
   Submissions: the armlock behind the back, the ankle lock (from the trip, was the trip and ride), the full nelson, the
   fireman's rack, the arm bar, the standing arm wrap.
4. **Names.** Where no name was given the hold is named for what it looks like: Lift and slam (leg to waist),
   Leg-and-neck crank (leg to head), Cradle (head to leg), Front lift slam (head to waist), Standing arm wrap (arm to
   waist), Drag and sweep (arm to leg), Headlock throw (arm to head).
5. **The tie-break** follows the Olympic criteria (highest-value move, then last to score); the referee calls a 0–0.
6. **Rounds 3 × 20 shoots** as asked; the Olympics use 2 × 3:00.
7. **"A pin" in the escalating bets** read as any finish, a pin or a submission (half the holds end in a tap). Say if
   pins and submissions should be separate bets.
8. **Several bets a match** (was one): up to three tickets a game by default, placed together before it starts. Read
   as closing the game once it is live, so a bet is never placed on a game already being watched. The game is simulated
   from its seed whatever tickets are on it, and each ticket settles by its result.
9. **The close cameras** are side on, like the main one, only nearer (and the far side's for a replay). The holds were
   drawn in one plane, the two bodies through each other and sorted front and back by hand, so a camera that goes
   round them shows a tangle. Say if a three-quarter angle is wanted for the standing work (the stance, the grips): the
   bodies and heads can be turned, and it reads there.
10. **Wrestlers as athletes**: every pose is taken as drawn, so the grips land where they did. A quarter of the poses
    reach further than an arm is long (a hold drawn with a nine-unit arm on a seven-unit body); the wrestler's build has
    long arms and a shoulder that goes with the reach, and what is still out of reach stops short rather than
    stretching. `packing` in `js/ui/athlete.js` is the build to tune.
11. **The second packer's skin** a tone down is new (heads alone told them apart before). Say if both should be the
    same again, or if each body should take its animal's own tone.
12. **Decided: rounds won** are a mechanism of the broadcast (the round's stats, the desk's word, the round winner's
    highlights), not of the result.
13. **Decided: weight classes** (PK-7), human sizes; the names follow boxing's and wrestling's, with Super and Ultra
    heavyweight above Heavyweight.
14. **Decided: the arm grab** goes round behind, like the waist grab (the sides change).
15. **Reversals** (PP-13): the tiers read as T1 → T1, T2 → T1, T3 → T2 (a finish reversed lands a hold, never a
    finish); only the reverser scores. The extra scoring makes for more finishes and fewer decisions on points (of 600
    matches: decisions 126 → 46, pins 95 → 152, submissions 134 → 175, technical superiority 245 → 227), and the
    prices were measured again so a packer priced at 70% still wins about 70% (js/content/calibration.js).

## References

- Mat layout (12 m square, 7 m circle with a 1 m centre circle, orange passivity zone, red and blue corners), scoring and
  the fall signal (whistle and a slap of the mat): Wrestling Canada's spectator guide, wrestling.ca/spectator-guide.
- Venue and corners (wrestlers report to their corner and return there between periods): NBC's Wrestling 101: venue.
- Look: green handheld palettes (four tones at first, six now), 1-pixel black outlines on sprites about 20 pixels tall.
