# Variety and fit: no two the same, every motion fitted to its moment

The sports on the Book's TV now move well (docs/ANIMATION.md), but they repeat, and they move to fixed numbers. A
repeated move is one drawing with at most two nudged copies; a strike is run into at one speed and struck at one moment;
a ball flies one arc and stops, or rolls and stops, and never bounces as a ball does; every match of a sport is played
in the same hall, under the same lights, before the same crowd. This pass is about two things, for everyone and
everything on the screen (the athletes, the officials, benches and extras, the balls and props, the goals and nets, the
sets, their edges, backgrounds, weather and lighting):

1. **Variety under like conditions.** The same thing happening twice looks different each time, as it would: another
   way of doing it, another tempo, another person's manner of it, the crowd and the room reacting their own way.
2. **Fit to the situation.** A move is shaped by where and how it happens, continuously: how far, how fast, how high or
   low, which side, a ball coming in bouncing or skidding or rolling slowly or arriving hot. Not picked from a few fixed
   cases, and never snapping between them.

The balls are changed most: one model of a real ball (pace, spin, bounce, roll, skid) shared by every sport. **That
model may change individual plays** (where a ground ball stops, which way a rebound goes, a ball deflected off a post),
and so the averages with them: that is allowed, and **reported**, not tuned away. Each sport it touches is run through
its balance report before and after, and the differences written up (BP-4).

Same checks as the other docs: **Auto** (`npm test`), **Report** (the sport's balance report), **Lab** (`tv.html`, the
sport's match and studio), **Game** (in the Sports Book). Same TV, same 160×120 picture, same six tones, same CRT. Same
rule as everywhere: everything is a function of the match's seed and the moment, so a replay or a scrub shows the same
picture.

## What the code does now (why it repeats, and why it does not fit)

- **Variety is three nudges of one drawing.** `animstate.js`'s `VARIANTS` takes a pose and makes two more from it (a
  little lower and wider; a little more upright with the arms higher), picked by a hash. It is used on the ends of a few
  moves (a celebration's roar, a shot's follow-through, the umpire's call, a kick). Most repeated moves are one drawing:
  a header, a catch, a tag, a pass, a throw, a block, a hold. Packing's hand fighting has six micro-moves and its
  break-outs six resets; Kickball's kick now has four finishes by kind.
- **Nobody has a manner of their own.** Every player of a build moves with the same tempo, reach and posture; the only
  per-player difference is DribbleHoops' body (height, bulk, hops) and a phase offset so runners are not in step.
- **Moves run to fixed numbers.** Globall's strike: the run-in at 56 px/s, the ball met at 0.75 s, a header leaving the
  grass 17 px out, whatever the ball and the man are doing. Kickball's kick: the same plant and swing whatever the roll's
  height or hop. The hooper's moves are keyed on fractions of a beat. Where a move must meet a ball, the ball is put where
  the hand or foot is (the hand does not reach for where the ball is).
- **Balls fly one formula each.** Globall's `flown()`: in the air one parabola to its end; on the grass a slowing slide
  to its end; then it stops. Kickball's `ballIn()`: an arc, a slowing slide, or a "bounce" that is `|sin|` (two hops of
  equal length, shrinking in a straight line). DribbleHoops' shots are proper arcs (`arcOf()`), but a miss comes off one
  of two points on the rim and the floor has no bounces of its own. No ball spins, skids, curls, checks or rolls out.
- **Props barely respond.** Globall's net bulges at one place behind the ball; posts, flags, boards, the hoop's rim,
  net and backboard, the bases, Packing's chairs and bottles, the rails and cones do not move when hit.
- **Every match is played in the same room.** Packing's hall: eight roof lights at fixed places, the same rows of crowd
  (their faces hashed from the row and seat, not the match), the same mat. Globall's, Kickball's and DribbleHoops'
  grounds are their club's or the league's, the same each time. Only FastCar has a time of day (`nightfall`, each track's
  sun) and only Beast Racing has the going (dirt to sloppy). Crowds bob on sine waves, all of a row together, and all
  rise at once at the same threshold of hype.
- **Officials, benches and extras have a few poses each,** cycled: the referee's handful of signals, the coach's
  gestures (AD-10), the umpire's calls, the desk.

## Stage V — Shared: variety

| ID | Requirement | Check |
| --- | --- | --- |
| VA-1 | **A bank, not a drawing.** Every move that repeats in a match (every move in each sport's list below) has at least **five** ways of being done, made of their own key poses (not nudges of one), plus the procedural changes of VA-2. Picked by the seed, the situation (VA-4) and the actor's manner (VA-3). | Auto (bank sizes) · Lab |
| VA-2 | **Each time a little different.** On top of the way picked: its tempo ±15%, its size (how far the arms and legs go) ±12%, the lead side or hand where either would do, the head and the free arm doing their own thing, a small lean either way. Never two the same in a row for one actor, and no one way more than 35% of a move's uses in a match. | Auto (spread) |
| VA-3 | **A manner of their own.** Every athlete, official and named extra has a manner, from their numbers and their seed: tempo (brisk … unhurried), size (compact … expansive), carriage (upright … hunched), flair (plain … showy), temper (calm … fiery). It weights which ways they pick (VA-1) and how (VA-2), the same all match long, so a player is recognisable by how they move, and two players are not. | Auto · Lab |
| VA-4 | **Picked by the moment.** The situation weights the way: the score and the time left, how big the moment is (the hype), how tired the actor is (VA-5), a rival in front of them, the crowd's mood. A goal in the last minute of a final is celebrated more than a third goal in a rout; a miss when ahead is shrugged off. | Lab |
| VA-5 | **Tired shows.** Each actor's fatigue rises through a match with what they have done (runs, holds, sprints) and drops at breaks: lower carriage, shorter stride, slower recovery, hands on knees at stoppages, more breathing in the idle. | Auto · Lab |
| VA-6 | **Eyes on it.** Every actor on a close camera looks at what matters to them (the ball, the man they mark, the referee, the scoreboard after a goal), the head turning ahead of the body with a lag, never fixed straight ahead. | Lab |
| VA-7 | **Things carry on after the body stops.** The loose parts (an ear, a tail, a mane, a robe, a towel, a shirt's tail, a ponytail, a net, a flag) lag behind the motion and settle after it, by how heavy they are. | Lab |
| VA-8 | **The spread test.** A test plays a match of each sport and counts each move's ways: every bank used, none over its share, no repeat in a row per actor; and the same seed gives the same choices. | Auto |

## Stage F — Shared: fit to the situation

| ID | Requirement | Check |
| --- | --- | --- |
| FT-1 | **Moves are shaped by the play, not timed by the beat.** Every move that meets something (a ball, a man, a bag, a rim, a mat) takes its numbers from the play at that moment: how far the target is, how fast both are going, how high (from the ground to over the head), which side of the body (left, right, across), and the ball's pace, spin and bounce. | Lab |
| FT-2 | **Blended between its extremes, continuously.** A move is authored at its extremes (low and high, near side and far side, soft and hard, short and long) and blended between them by those numbers, so a catch at chest height on the left is between the drawn ones, never snapped to the nearest. | Auto (no frame-to-frame jump between neighbouring situations) · Lab |
| FT-3 | **The hand goes to the ball.** At the moment of contact the hand, foot, head or chest is at the ball's real place, reached by the rig (AN-3: hand and foot targets, the elbow and knee solved), the body following as far as it needs to (a long reach takes the shoulder, then the trunk, then a step). The ball is never moved to the hand. | Auto (contact distance) · Lab |
| FT-4 | **Arriving on the right foot.** A run to a contact (a strike, a header, a kick, a layup, a tag, a shot at the legs) adjusts its last strides so the plant foot lands where the move needs it: lengthened or shortened, a stutter step, a hop. The run-in's speed is the actor's real speed, by `gait(v)`. | Auto · Lab |
| FT-5 | **Height decides the body.** Low (a scoop, a crouch, down on a knee, a dive along the ground), waist, chest, head, overhead, out of reach (a jump, its height from how far up the target is and the actor's hops, a leap at a wall, a dive in the air). | Lab |
| FT-6 | **Pace decides the give.** A soft ball is taken with still hands; a hard one with the hands, the body and a step giving back with it; a hot one may be fumbled, parried, or knock the receiver back (results: B-stage). | Report · Lab |
| FT-7 | **Distance decides the effort.** A pass, a throw, a shot, a kick, a shove: short ones are a flick of the limb, long ones the whole body, wound up further and followed through further, with a step or a crow hop into it. | Lab |
| FT-8 | **Bodies of every size.** Lifts, throws, carries, collisions and catches scale with the actors' sizes and weights and the difference between them: a big one lifted lower and slower, a small one knocked further. | Lab |
| FT-9 | **The fit bench** in `tv.html` (with AN-9's): a move with its numbers on sliders (distance, height, side, pace, bounce), played at speed and slowed, so the blend can be judged at every setting. | Lab |

## Stage B — Shared: balls and props

| ID | Requirement | Check |
| --- | --- | --- |
| BP-1 | **One ball.** A ball is a state (where, how fast each way, its spin) moved in small fixed steps under gravity, air drag and its spin (curl on a struck ball, dip from topspin, float from backspin, the knuckle's wobble). Deterministic: the same start, the same flight. Each sport's ball has its own size, weight, bounce and grip. | Auto |
| BP-2 | **It bounces as a ball does.** Off a surface it keeps a share of its pace down (its bounce) and along (its grip), its spin trading with its pace: topspin skids on and kicks forward, backspin checks and sits up, a sidespun ball kicks sideways. Each hop shorter and lower than the last, then a skid, then a roll that slows to a stop, by the surface. | Auto · Lab |
| BP-3 | **Surfaces of their own.** Grass (long, worn, the goalmouth bare), dirt, the kickball infield, hardwood, the rim, the backboard, the posts and bar, the net, a wall or board, the mat, a body (a shin, a chest, a hand). Each with its bounce, grip and roll. | Auto |
| BP-4 | **The plays use it** (results may change): where a ground ball in Kickball hops and stops (and so how hard it is to field), a Globall ball's bounce in front of a keeper, a pass skidding on worn grass, a shot off the post going in or out, a deflection off a body, which way and how far a DribbleHoops miss comes off the rim or glass (and so who gets the rebound). Each sport's report run before and after, and what moved written up (goals, runs, points, rebounds a match, each side's chance of winning, and the plays the ball now decides): any change is allowed, none is tuned back unless asked. | Report |
| BP-5 | **Seen spinning and moving.** A ball's panels turn with its spin; a hard-struck ball leaves a trail by its pace; it squashes a pixel on a hard hit or a hard bounce; its shadow is under it from the venue's own light (ST-3), smaller and paler the higher it is. | Lab |
| BP-6 | **Goals and nets take the ball where it hits.** A net bulges round the point the ball enters, by its pace, and sways back; a ball in the side netting ripples the side; a post or bar rattles and rings when struck; the hoop's net swishes clean, kicks on a rim-in, jumps on a bank; the rim shakes and the backboard shudders on a dunk or a hang. | Lab |
| BP-7 | **Props respond.** Kicked into, hit, slid into, leant on or knocked over, every prop moves as its weight has it and settles: a corner flag, an ad board, a base shifted by a slide, a bottle knocked off a step, a chair, a towel thrown, a robe dropped, a rope sagging, a cone, debris on a track, the rail. | Lab |
| BP-8 | **The ball bench** in `tv.html`: a ball thrown, struck or dropped at any pace, height and spin onto any surface, its flight drawn and its numbers shown. | Lab |

## Stage S — Shared: sets, settings, ambience and light

| ID | Requirement | Check |
| --- | --- | --- |
| ST-1 | **Each match its own venue on the day.** From the match's seed and its billing: how full the house is (a big match full, a dead rubber patchy, empty seats in blocks), who is in it (the home share, a travelling end), the banners, signs and boards up, the dressing of the set (Packing's lights and drapes, a ground's boards and flags), within the venue's own design so it is still recognisably the place. | Auto (spread) · Lab |
| ST-2 | **No weather, for now; the atmosphere is for the look only.** No rain, wind or fog in this pass. What there is of the atmosphere (the time of day and its light for the outdoor sports, the clouds and the sky, the lighting state of the indoor ones: ST-3, ST-4, ST-7) is seen and never touches a match or a race: the same seed plays the same whatever the sky. (Beast Racing's going is the race's own, as it already is, and not part of this pass.) | Auto (results the same under any atmosphere) · Lab |
| ST-3 | **Light from somewhere.** Each venue's lights have places: the sun's direction and height, floodlight towers, the roof lights. Shadows fall from them (long at dusk, several faint ones under floodlights), the side of a body facing the light is a tone up, a figure crossing into shade drops a tone (as FastCar's cars do). | Lab |
| ST-4 | **Light that changes with the show.** Lights down and spots on for an entrance, flashes from the stands on a big moment (one, then many), the scoreboard's glow, the lights coming up for the result; at a night match the floodlights' haze; through a long match the day moving on. | Lab |
| ST-5 | **The crowd as people.** A crowd is many people, each with a manner (VA-3) and a kind (a superfan, a family, a kid on shoulders, someone on the phone, eating, asleep, a flag waver, the other side's fans), each with idles of their own and reactions graded by the moment. A reaction spreads from where it happens outward, with lags, not the whole stand at once; the other side's fans react the other way; now and then a wave goes round. | Auto (no row in step) · Lab |
| ST-6 | **The edges of the field live.** Boards scroll and change, ropes and rails sag and are leant on, the line judges and ball kids stand at them, photographers kneel along them and swing to follow, stewards face the crowd. | Lab |
| ST-7 | **Backgrounds move.** Clouds drift with the wind, birds cross, a plane or the blimp goes over, traffic beyond the ground, the city's lights at night; slow and seldom, so the picture is never still and never busy. | Lab |
| ST-8 | **Still the same TV.** All of it in the six tones, through the same picture pass and CRT, nothing laid over the picture; a weather or light change never makes the play hard to follow (the ball and the players stay readable: a test measures their contrast). | Auto · Lab |

## Stage E — Shared: supporting actors and extras

| ID | Requirement | Check |
| --- | --- | --- |
| EX-1 | **Officials move with the play.** Referees, umpires, stewards and judges keep a view of the play (circling, backpedalling, sprinting to keep up, crouching for a close one), signal with eased, readable motions, each with a bank (VA-1) and a manner (VA-3: a showy one and a curt one). | Lab |
| EX-2 | **Benches and corners are alive.** Coaches, managers, substitutes, corner men and crew: idles (talking, drinking, stretching, watching), reactions graded by the moment, and their own business (a substitute warming up along the line, a corner man with towel and bucket, a coach with a board). | Lab |
| EX-3 | **The desk and the broadcast's people.** The announcers, the ring announcer, the reporter on the field: turned to each other and the camera, gesturing in banks, never frozen. | Lab |
| EX-4 | **Extras of each sport.** Ball kids, medics with a stretcher, cameramen, mascots and cheerleaders, grooms, outriders and the starter, the pit crews and marshals, the ring card holder: each on screen where they belong, doing their job, with their own banks. Listed per sport below. | Lab |

## Stage P — Prize Packing (first)

| ID | Requirement | Check |
| --- | --- | --- |
| VP-1 | **Neutral with style.** Hand fighting from a bank of at least ten moves (swipes, collar ties, wrist control, underhooks, two-on-one, snap-downs, fakes, level changes, circling, pushing the pace forward), weighted by each packer's manner (an aggressor presses forward, a counterpuncher circles and waits); the distance between them varying continuously, not two set spacings. | Auto (spread) · Lab |
| VP-2 | **Takedowns by distance and level.** From a bank: double leg, single leg, high crotch, ankle pick, body lock, snap-down to the front headlock, the duck under; which one by how far apart they are, how low the other stands and from which tie-up. The shot's length from the real distance (a long shot from outside, a short one from a tie). | Auto (spread) · Lab |
| VP-3 | **Each hold done more than one way.** The suplex as vertical, belly-to-belly, German (from behind) and, now and then in an entertainment-minded packer's hands, held delayed; the slams, trips and throws each with their ways; held up, carried and dropped by the two packers' weights (FT-8: a heavy one lifted lower and slower, with more strain). | Lab |
| VP-4 | **Where on the mat.** The pair's place on the mat is continuous and seen: driven to the edge, a foot out, the referee's reset to the middle; a hold near the edge fought to stay in. | Auto · Lab |
| VP-5 | **The packers' own business.** Between rounds: sat in the corner with a towel, a drink, a corner man talking at them; the robe off and on; an entrance of the packer's own (a walk, a strut, a dance, a stare-down, a slap of the chest), picked by their manner. | Lab |
| VP-6 | **The hall per bout.** The venue on the day (ST-1): the size of the house by the card, the light rig's colour pattern and drapes per event, spots on the aisle for the entrances (ST-4), flashes on a slam, the house lights up for the result. | Lab |
| VP-7 | **The referee and the room.** The referee with a bank of positions and signals (EX-1), the corner men (EX-2), the ring announcer for the entrances and the result (EX-3), photographers along the platform, the front rows reacting by side (ST-5). | Lab |
| VP-8 | **Borrowed from the other combat sports, for the moments around the wrestling.** The sport stays Olympic-style wrestling with some showmanship, no strikes; the others are reference for like moments. From **boxing**: the pre-bout (the stare-down in the middle, the referee's instructions, the touch of hands), between rounds (the stool, the corner man's towel, water and words, the cut man's business, up off the stool at the call), and the end (the wait for the decision, the hands raised, the embrace or the turned back, the loser's corner). From **MMA**: the tap (two or three quick taps on the mat or the body, the referee diving in to break it, the release), and the slams' weight and impact. From **entertainment wrestling**: the showmanship (playing to the crowd, the pose, the taunt, the delayed suplex held up for the crowd, the big entrance), kept within what a real hold allows. | Lab |

## Stage G — Globall

| ID | Requirement | Check |
| --- | --- | --- |
| VG-1 | **The first touch by the ball.** A ball coming in is taken on the foot, the thigh, the chest or the head by its height, cushioned by its pace (FT-6), and turned with by where the player goes next; a hot one bounces off and gets away (results). | Report · Lab |
| VG-2 | **Passes and shots by distance, height and angle.** Side-foot, driven, lofted, chipped, curled, volleyed, half-volleyed, toe-poked; each a bank. | Lab |
| VG-3 | **The keeper by the ball.** The dive's height and reach blended from where the ball is going (FT-2), a catch, a parry, a tip or a fumble by its pace and spin (results: BP-4), off the line by the distance to the man. | Report · Lab |
| VG-4 | **Set pieces with variety.** Corners and free kicks with their own run-ups; the wall's jump; throw-ins short and long. | Lab |
| VG-5 | **The ground on the day.** Floodlights at night, the travelling end's flags, the substitutes warming up, ball kids, medics, photographers behind the goal. | Lab |

## Stage K — Kickball

| ID | Requirement | Check |
| --- | --- | --- |
| VK-1 | **The roll and the kick by the ball.** The roller's delivery a bank per kind; the kick shaped by the roll's real height, hop and pace as it arrives (a hopping roll kicked on the up, a slow one charged). | Lab |
| VK-2 | **Fielding by the hop.** A ground ball fielded by how it is bouncing when it arrives (BP-2): charged, a short hop, a long hop, backhanded, a drop to a knee, a dive; fumbled now and then by its hop (results). | Report · Lab |
| VK-3 | **Throws by distance.** A flip, a sidearm, an overhand, a crow hop, a one-hop throw from deep; thrown at the bag's man, not a point. | Lab |
| VK-4 | **Catches by height.** Basket, at the chest, overhead, over the shoulder on the run, at the wall (AK-1), sliding. | Lab |
| VK-5 | **Running the bases by speed.** Rounding a bag with a curve by speed, a look to the coach, the coach's windmill or stop sign. | Lab |

## Stage D — DribbleHoops

| ID | Requirement | Check |
| --- | --- | --- |
| VD-1 | **The dribble by the defender.** Crossover, between the legs, behind the back, hesitation, spin, protect; which by how close the marker is and which way they lean. | Lab |
| VD-2 | **A shot of their own.** Each shooter's release (its height, its quickness, its hitch, its follow-through) from their numbers and seed, the same all match (VA-3). | Lab |
| VD-3 | **Rebounds off the iron.** A miss's bounce off the rim and glass from the ball model (BP-2, BP-3), and so who gets to it (results). | Report · Lab |
| VD-4 | **Passes by distance and lane.** Chest, bounce, overhead, lob, the no-look and the behind-the-back for a showy passer. | Lab |
| VD-5 | **The arena.** Player introductions in the dark with spots, the mascot and cheerleaders at stoppages, the bench on its feet, the fans behind the basket waving at a free throw. | Lab |

## Stage R — Beast Racing (Fastrack)

| ID | Requirement | Check |
| --- | --- | --- |
| VR-1 | **The stride by speed.** Cadence and stride length continuous with speed (not one rate), the lead changed through the turns, the stride shortening as a runner tires. | Lab |
| VR-2 | **The jockeys' ways.** Hand ride, a look back under the arm, the whip shown or used (by the rules), sitting still on a winner. | Lab |
| VR-3 | **The going seen.** Clods thrown up behind by the going's depth, the colours of the silks muddied, spray on a sloppy track. | Lab |
| VR-4 | **The day at the track.** The post parade with the outriders and the pony, the starter on the stand, the stalls loaded with variety (a reluctant one, a push from the handlers), the gate break (still to study). | Lab |

## Stage C — FastCar

| ID | Requirement | Check |
| --- | --- | --- |
| VF-1 | **The car on its springs, all ways.** With the pitch already in, the roll into a corner (by speed and how tight), a bump and a kerb shaking the car, sparks off the floor on a heavy landing. | Lab |
| VF-2 | **The pit crew's ways.** Each crew member's job with its bank and its manner; a slow stop seen to be slow (a stuck wheel, a fumble). | Lab |
| VF-3 | **The day.** Clouds and the sky, the flag-wavers in the stands, the marshals at their posts. | Lab |

## Order of work

1. **Stage V and the bones of F:** the bank and manner (VA-1 – VA-4) and FT-1 – FT-3, because every other line builds on
   them. VA-8's test goes in with them.
2. **Prize Packing**, all of P, with the shared pieces it needs from S and E (ST-1, ST-4, ST-5, EX-1 – EX-3), as asked.
3. **Stage B**, the ball, with a report before and after for each sport it touches, then Kickball (its ground balls show
   the most), Globall, DribbleHoops.
4. The rest of S and E, and the other sports' lines.

## Interpretations to confirm

Settled (December 2026): Packing stays Olympic-style wrestling with showmanship, the other combat sports only reference
for like moments (VP-8); the ball model may change results by any amount, reported before and after (BP-4); no weather
for now, and the atmosphere never affects a match or a race (ST-2).

1. **Five ways a move** (VA-1): a floor, with more for the moves seen most (the run, a pass, a shot, hand fighting).
2. **A manner per actor** (VA-3) from their numbers where there are some (speed, power, hops) and the seed for the rest;
   kept across matches, so a favourite player moves the same way every time.
3. **Crowds as people** (ST-5) stay heads and shoulders at the far cameras, with their kinds shown at the near ones.

## As built (December 2026)

First, the shared variety and Prize Packing (on main; `tests/variety.mjs` in `npm test`):

- **`js/ui/variety.js`** (Stage V): `mannerOf()` a manner per actor (tempo, size, carriage, flair, temper) from their
  numbers and seed (VA-3); `chooser()` / `assign()` picks from a bank, never the same way twice running for one actor,
  none over 35% once there are five picks, weighted by the moment and the manner, made once in a broadcast's beat order
  and kept, so a replay or a scrub picks the same (VA-1, VA-2, VA-4); `jitter()` tempo ±15%, size ±12%, a side and a lean
  (VA-2); `styled()` a pose made bigger or smaller and more upright or hunched by the manner; `spread()` for VA-8.
  Not yet: fatigue (VA-5), eyes on it (VA-6), loose parts (VA-7), and the fit stage (FT).
- **Prize Packing**: each packer's manner from their weight, record and streak, their idle at their own tempo and,
  standing, in their own carriage and reach. Hand fighting from eleven moves, weighted by temper, a fiery one edging in
  (VP-1). Takedowns in five ways (the double leg, the single leg, the ankle pick, the snap-down out of a collar tie, the
  duck under), liked by the grip they land in (VP-2). The suplex in five ways (vertical, quick, delayed for a showy
  packer, short, high), and every slam's lifted one held lower the heavier they are than the lifter (VP-3, FT-8).
  Entrances (walk, strut, fists, a point to the house, the chest slapped), the stare-down before the handshake (still, on
  the toes, the head cocked, chin up, a look away), the corner between rounds (a drink, the face wiped, leant back, head
  down, blowing), the tap on a submission (on the mat, on the holder, frantic), the winner's celebration (fists, arms
  wide, a point, the chest, a bow) and the resets after a break, each from its bank (VP-5, VP-8). The referee watching in
  five ways (EX-1). The hall per bout: six to nine roof lights placed for the night, the house from half to full by the
  card, empty seats in blocks, the faces sat in it, a reaction reaching the far seats after the near ones, flashes from
  the stands on the big moments, the house lights up for the result (VP-6, ST-1, ST-4, ST-5).
- Results: Prize Packing's outcomes are untouched (all of it is in the drawing).

Then the ball (Stage B), in the sims as much as the drawing:

- **`js/sport/ball.js`** (BP-1 – BP-3): one ball for every sport. Flight under gravity, drag and spin (topspin dips,
  backspin floats); off a surface it keeps a share of its pace up and loses some along, its spin trading with its pace;
  each hop lower and shorter, then a roll to a stop by the surface (dirt, grass, worn grass, hardwood, rim, glass, mat);
  how it is bouncing at any moment and how hard that makes it to take cleanly (a roller, a short hop, an in-between
  hop, a long hop, by its pace). Deterministic, shared by the sim and the drawing.
- **Kickball** (BP-4, VK-2): grounders, bunts and dribblers are kicked with an angle and spin and hop and roll by the
  ball, fielded on whatever hop they are on, the bobbles by that hop and pace (tuner `hopBobble`); a fly that drops
  bounces on from where it lands, over the fence on the hop if it gets there high enough (tuner `wallH`, in place of the
  old chance `hopOver`). The ball on screen follows the same path. Report, 400 matches: runs 8.76 → 9.09 a match,
  singles 25.20 → 22.64, doubles 2.44 → 4.15, bounced over 0.07 → 0.09, errors 2.00 → 2.01, the visitors win 46.8% →
  48.5%.
- **DribbleHoops** (BP-4, VD-3): a miss comes off the iron from the shot itself: off the front it pops up and comes back
  short toward the shooter; off the back it goes long and, as often as not, to the weak side; the longer the shot, the
  longer the rebound. Report, 200 matches: offensive rebounds 34.1 → 30.8 a match (the defence takes 64% → 67%), points a
  side 112.6 → 113.2, layups 28.7 → 37.0 (more put-backs at the rim), close shots 52.8 → 44.1, home wins 52% → 50%,
  overtime 7% → 4%.
- **Globall** (BP-4, VG-3): a save is held or parried by how hard the shot arrives and whether it bounced up in front of
  the goalkeeper; some parries spill loose in front of goal (tuner `spill`) rather than out for a corner; some misses
  are off the post or the bar, in off the inside (`postIn`), back out into play (`postBack`) or away (`woodwork`). Report,
  400 matches: goals 2.50 → 2.90 a match in normal time (2.83 → 3.27 with extra time), saves held 45% → 29%, spilled
  loose 1.83 a match, off the woodwork 2.09 (0.41 in, 0.96 back into play), corners 5.38 → 4.68, settled in normal time
  72.5% → 76.8%, on penalties 10.3% → 7.8%. Every booking's replay is now placed first, at its own restart.
- Not yet drawn: nets and props that respond
  (BP-6, BP-7), the ball seen spinning (BP-5), and the fit stage (FT).

Then the other sports' athletes and grounds:

- **`js/variety.js`**: the picks and manners split out with no drawing in them, so a sport's broadcast can pick as its
  drawing does (`ui/variety.js` re-exports it with the poses).
- **Globall** (VG, VA-1, VA-3): the celebrations a bank of six (the finger to the lips at the other side's fans, down on
  one knee pointing at the sky, added to the slide, the arms-back run, the corner flag and the leap), never one scorer's
  same way twice running; every player drawn in their own manner, from their name, number and place (a forward showier
  than a defender).
- **Kickball** (VA-3): every player in their own manner, from their speed, arm and power as well.
- **DribbleHoops** (VD-2): each shooter's own jump shot: how deep the dip, how high the set point, quick or deliberate to
  it, the release arm, the guide hand, the follow-through held long or dropped early, a hitch at the top for some; the
  ball still leaves the hand on time.
- **Beast Racing** (VR-2): each jockey's own way of riding, all race: driving, a hand ride, the whip, scrubbing with the
  elbows out, or hands and heels; cruising, sat still, a look back under the arm now and then, tucked low, or sat higher.
- **The grounds on the day** (ST-1): Globall's, Kickball's and DribbleHoops' houses from the match's seed and how big a
  match it is (a final full): empty seats in blocks along the rows, and the faces sat in them the match's own.
- Results: none of this changes a result.

Still to come: the remaining shared pieces (fatigue VA-5, eyes on the ball VA-6, loose parts VA-7), the fit stage (FT),
nets and props that respond (BP-6, BP-7) and the woodwork, the spill and the rim's carom drawn, light and its changes
(ST-3, ST-4) for the grounds, the edges of the field (ST-6), backgrounds (ST-7), and the officials, benches and extras of
the other sports (EX), with VG-1 – VG-5, VK-1 – VK-5, VD-1, VD-4, VD-5, VR-1, VR-3, VR-4 and VF-1 – VF-3.

Then more frames, the first of the reference pass's remainder, and the fit begun:

- **More frames** (docs/ANIMATION.md, More frames): the TV at 24 frames a second; Prize Packing's steps at 24; no pose
  flipping between two drawings in Globall and Kickball (`swing()`, `flow()`), Packing's idles continuous and eased
  into each other, DribbleHoops' referee's signals eased.
- **Reference**: DribbleHoops' layup and dunk take-off drive the knee up to the waist (a slow-motion layup clip).
- **`js/ui/fit.js`** (Stage F): `reach()` puts a hand or both on a target, the arm's lengths kept, leaning in when it is
  out of reach (FT-3); `byHeight()` blends a move's low, middle and high poses (FT-2, FT-5); `strideTo()` times a run so
  a chosen foot comes down at a chosen moment (FT-4). Used by: Kickball's outfield catch (a short one at the waist, a
  liner at the chest, a slice at the shoulder, a fly or a pop overhead, the hands where the ball comes down), Globall's
  strike (the run-in's strides timed so the plant foot comes down as the plant begins), Globall's save close-up (the
  keeper's gloves reach the ball's own point, high or low, at the post or in the corner, the body stretching in when
  the ball is beyond the arms; a caught ball held where the gloves are drawn), Globall's headers (met at the height
  the cross comes in at: a little spring for one just over the head, a full leap taken off further out and held longer
  for one hung up high, higher again in traffic, the two beside them going up to match), Kickball's fielding in the replay
  cameras (VK-2: a fielder taking a grounder or a throw close by has the hands where the ball is, down in the dirt for one
  rolling, at the waist or chest for one on the hop, up for one bounding high), and the throw back to the
  roller (from the side it was fielded on, looped higher the further it came, the hands to where it comes in), DribbleHoops'
  rebounds (`move(B, 'rebound', { high })`: one gathered close under the rim snatched at the top of a full jump, a long
  carom met at the face or the chest off a little hop), and its catches (a bounce
  pass taken low at the hips, bent to it; a chest pass anywhere from the chest to up by the face, the ball flown to that
  height), and Prize Packing's grips (a packer in a grip, a hold or an end has each hand near the
  other's neck, head, elbow, waist or knee put on it, whatever sizes, manners and idles did to the drawing).
- **Tired shows** (VA-5), Prize Packing first: each packer's fatigue climbs through a round with the work (more for the
  one shooting or holding, more again for the one held and fighting it; less for a quick one), and comes down by almost
  half at the chairs between rounds. The more tired, the lower the carriage and the deeper and quicker the breathing in
  the idles. A one-round bout ends about a quarter tired; three hard rounds end most of the way. Globall's players
  too (`tiredAt()`, ui/variety.js): a third worn by half-time, some of it back over the break, most of the way by full
  time, near spent after extra time; a keeper less so. `tire()` wears any manner the same way for the other sports.
- **Eyes on it** (VA-6), begun: `eyesOn()` (ui/fit.js) tilts the head about the neck toward a point, as far as a neck
  goes, a target behind left alone; `drawAt(…, { eyes })` takes it as a point on the picture. Used by Globall's strike
  (on the ball till it is struck), the keeper in the save close-up (on where it is going), Kickball's outfield catch and the roller taking the throw back (watching it all the way
  in, a moment behind it).
- **Loose parts** (VA-7), begun: `lagOf()` (js/variety.js) is how far a loose part is left behind what it hangs from,
  from where that was a moment ago and before, as a spring with a damper: it trails a move, swings past when the move
  stops, and settles, slower the heavier. No state kept, so a replay or a scrub draws the same. Used by Prize Packing's
  robes (the hem trailing the walk down the aisle and swinging on as they stop at the chair). Beast Racing's horses
  carry their tails by their gait: streamed out behind at the gallop, rising and falling a beat after the stride; hung
  at a walk or stood, swinging a little after each step (`o.trail` to let it down slowly as they pull up).
- **The rim's carom drawn** (VD-3): a miss now comes up off the side of the rim the sim sent it toward (back, front or
  across to the weak side), the shot's own last moment and the rebound's first meeting there with no jump at the cut.
- **Globall's woodwork and spill drawn**: the replay from behind the net shows the ball off the post or the bar only
  when it was (it was a coin toss before); one in off the woodwork is seen striking the inside of the post or the
  underside of the bar and dropping in, the net taking it a moment later; the call says it hit the post or rattled the
  bar. A spilled save drops off the gloves in front of goal and bobbles there loose, not pushed wide.
- **The rim rattled** (BP-6): a miss that comes off the iron sets the rim ringing and the net jostling for under half a
  second from the moment the ball was on the ring (found by looking back over where the ball has just been), less than
  a make's kick and never drawn bold. A make's kick and a dunk's shake as before.
- **The ball seen turning** (BP-5): a close-up ball's panels turn with how far it has come across the picture, so a
  ball on its way is seen rolling and spinning; its shade stays underneath, lit from above (Globall's and Kickball's).
- **The corner flag brushed** (BP-7): the scorer ducking under it sets the pole whipping over and back on its spring
  and settling, the flag going with it.
- **Kickball tires too** (VA-5): the players carried a little lower as the innings go by, the roller most.
- **Light from somewhere** (ST-3), for the grounds: each match has its sun (`lightOf()`, ui/fieldcam.js, from the seed;
  for the look only), which way the shadows fall and how long they are, short near midday, long late in the day. In
  Globall's and Kickball's field cameras every player's shadow is drawn out from the feet the way the sun throws it, and
  the ball's shadow lands further off the higher it is. Globall's sun is behind the main stand, so its shadows fall
  toward the far side, agreeing with the stand's own shade on the broadcast picture, which reaches further down the
  pitch on a late, low sun; the close-ups' shadows are drawn out to the sun's side.
- **The edges of the pitch alive** (ST-6), Globall's field cameras: photographers knelt in a row behind each goal line
  either side of the goal, each lens swinging after the ball at its own speed; ball kids along the touchlines, shifting
  their weight, watching it; stewards in hi-vis along the front of the stands, facing the crowd. Who and where from the
  ground's seed, the same all match; none drawn right under a camera's lens.
  Kickball's field cameras likewise: a ball kid crouched in foul ground off each line, up on their feet as the ball
  comes their way, and photographers knelt either side behind the plate, their lenses after the ball.
- **The sky moving** (ST-7), Beast Racing: a few clouds low over the course, fixed in the world (they hold still
  against the land as the camera pans) and drifting slowly downwind; once in every forty seconds or so a few birds cross,
  flapping. The day's own (from its heat), for the look only. FastCar's clouds were already drifting; Kickball's and
  Globall's cameras never see open sky (the stands fill the top of every shot), so they have none.
- **Distance decides the effort** (FT-7), DribbleHoops' passes (`move(B, 'pass', { far })`, from the pass's length): a
  short one flicked off the chest with no step; a long one wound back, stepped into, the body through it and the arms out
  to full stretch, held longer after. The ball leaves the hands at the same moment, so the timing is unchanged.
  Kickball's throws in the replay cameras likewise (VK-3): by the length of the throw the fielder is letting go, a short
  one flipped sidearm from low, a long one from deep stepped into on a crow hop, the body after it.
  Globall's kicks in its field cameras: by how far the ball goes, from a side-foot touch for a short pass to the whole
  strike for a long ball.
- **The tag goes to the runner** (FT-3, AK-5): Kickball's tag at a base puts the fielder's glove, ball in it, on the
  runner's lead foot as it comes in on a slide (their reaching hand on a head-first one), wherever this slide has them;
  `drawAt(…, { hand })` puts a hand on a point on the picture for any close-up.
- **The first touch by the ball** (VG-1), Globall's field cameras: a player taking a ball that is off the grass meets it
  at its height, blended from the foot to the thigh (the knee lifted level to it), the chest (leant back, the chest out,
  the arms wide) and the head.
- **The dribble by the defender** (VD-1, FT-2): DribbleHoops' dribble is blended by how close the marker is
  (`move(B, 'dribble', { press })`): from eleven feet in, the carrier turns side on to them with the arm out as a bar,
  the ball bounced lower and quicker, reaching the full protect stance at three feet (where it used to switch to it at
  seven, all at once).
- **The kick by the roll** (VK-1, FT-2): a bouncy roll now arrives at its own point in a hop (from on the dirt to up at
  the knee, from the roll's time), and the kicker's swinging foot is raised to meet it there.
- **Pace decides the give** (FT-6), Globall's save close-up: a hard shot held rocks the keeper back into the goal a
  moment, the ball pulled into the body; a soft one is taken with still hands (from the shot's pace as it arrives).
- **Tired shows** in DribbleHoops too (VA-5): at a free throw the players off the lane lean on their knees by how far
  into the game it is, a few in the first quarter, most by the fourth and in overtime. Beast Racing's runners already
  tire (the spent gallop: a hoof down longer, the moment in the air gone).
- **The fit bench** (FT-9) in `tv.html`: pick a fitted move (DribbleHoops' rebound, catch, pass and dribble; a hand or
  both to a point; Globall's first touch, kick and header), drag its setting or let it sweep, with the move at five
  settings side by side under it. `tests/variety.mjs` steps every one through its settings and checks no step between
  neighbouring settings is a jump (FT-2), and that the bench draws them all.
- **Eyes on the ball** in the field cameras (VA-6): every player in Globall's and Kickball's field cameras turns their
  head on the neck toward the ball (`stood(…, { lookAt })`, ui/fieldcam.js), measured as the body's own turn is, as far as
  a neck goes, so a player running one way looks across at the ball the other.
  Since: the horses' manes blown back at the gallop and flicking a beat after the stride, and the tail let down with
  the speed as a runner pulls up and walks off after the wire rather than dropped at once.
- **Officials move with the play** (EX-1), Globall's field cameras: the referee on the diagonal, about twelve metres off
  the ball and a beat behind it (where it was over the last second), running when the play moves and stood watching it
  when it settles; an assistant along each touchline keeping level with the ball in their own half. Black kit, eyes on
  the ball. (The broadcast camera's referee was already there.)
  Kickball's field cameras: an umpire in foul ground off first and one behind second, set with the hands on the knees
  and eyes on the ball, up and turned to it once it is past them. (The plate umpire's calls were already there.)
- **The floor's edges** (EX-4, VD-5), DribbleHoops: photographers sat along each baseline either side of the basket's
  support, turned to the ball; the home mascot by the home bench end, cheering (fists, arms wide, clapping, a hop)
  through timeouts, free throws, subs and whistles and the home side's big moments, stood watching otherwise.
- **The day at the track** (VR-4, EX-4), Beast Racing: two outriders on plain horses in the post parade, one leading the
  field out of the horse path and one bringing up the rear, just outside the line of runners.
- **The car on its springs, all ways** (VF-1), FastCar: besides the pitch, the body rolls onto its outside springs in a
  corner by the turn's pull (how fast it is turning times how fast it is going), the outside dipped and the inside
  lifted, up to about 3° in the hardest corners, as slight as stiff springs have it; never in the pits or once out.
- **The marshals** (VF-3), FastCar: a marshal's post on the outside of every real corner, beyond the wall, its flag
  furled down the pole while the race runs and waved big through a caution. Beast Racing's stride by speed and the
  going seen (VR-1, VR-3) were already there: cadence rising with speed, the spent stride shortening, wet going throwing
  up more dirt and muddying the silks.
  And at the gate: the starter up on his stand off the inside, the flag held up until the field is away, and an assistant
  starter at each end of the gate watching down the stalls; gone once the gate is drawn off.
- **The base coaches** (VK-5), Kickball's field cameras: one in each coach's box in foul ground; third's windmills the
  runners round while the ball is deep and throws both arms up to hold them once it is back in the infield, first's
  watches it crouched. Not done, as nothing would show them: DribbleHoops' cheerleaders (every timeout and break is shown
  from the huddle; it would need a new cut in the broadcast) and Globall's medics (its sim has no injuries).
- **The Book after the ball** (BP-4): each sport's prices checked against 4000 games after the ball model's changes.
  Kickball (0.32 → 0.34, 0.50 → 0.50, 0.67 → 0.67) and DribbleHoops (0.33, 0.49, 0.66) still land as priced; Globall had
  drifted (0.35, 0.50, 0.64: favourites winning a little less than they should), and its calibration was rerun at 3000
  games a point, now 0.34, 0.49, 0.67.
- **Corners with variety** (VG-4), Globall's corner close-up: each corner taken one of three ways (an arm raised to the
  box, then the long run; a short quick run from close; a pause stood over it, then a wide angled run in), and swung in
  toward the goal or out away from it. The wall's jump at a free kick was already there.
