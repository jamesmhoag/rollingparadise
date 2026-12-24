# Animation pass: transitions, bodies, running, and each sport's missing moves

The sports on the Book's TV (Prize Packing, Kickball, DribbleHoops, FastCar, Globall) play right but move stiffly: poses
swap rather than flow, a turn is a snap, the same few moves repeat, heads change size against bodies, and every run is
one run. This pass fixes that in two layers. **Stage A** is shared: how any figure gets from one pose to the next, one
scale for head and body, a full set of runs with their starts, stops and cuts, and two bodies in contact drawn as one.
**Stages B–F** are each sport's own moves, which build on Stage A.

Same checks as the other docs: **Auto** (`npm test`), **Report** (the sport's balance report), **Lab** (`tv.html`,
the sport's match and studio), **Game** (in the Sports Book). Same TV, same 160×120 picture, same six tones, same CRT;
"transitions between poses animate in a few low-res frames" (SPORTS-TV BC-7) still holds: the frames stay low-res,
what changes is which frames.

Where it lives: the body in `js/ui/athlete.js` (the rig and the drawing), the heads in `js/ui/heads3d.js` and the
drawn profile heads in `js/ui/channels/packing.js` (`headFor`, `pixelsOf`), the hooper's keyed moves in
`js/ui/hooper.js`, each sport's poses and broadcast in `js/ui/channels/<sport>.js`.

## What the code does now (why it looks the way it does)

- **Poses are mixed straight across, in even steps.** Packing moves a pose along in steps of an eighth of a second
  (`STEP = 8`, `stepped()`), mixing the two drawings' joints linearly in the picture. No easing, no settle, and the mix
  always starts from the beat's stored pose, not from where the figure actually is. DribbleHoops' `keyed()` does ease
  between keys, which is why its moves already read smoother.
- **A turn is a flip at the halfway frame.** Every `fig`/`dir` in Packing's `packers()` switches when the mix passes
  0.5 (`u < 0.5 ? from.dir : to.dir`): the body is mirrored in one frame.
- **Heads do not scale with bodies.** The body is drawn at the camera's zoom `z`, continuously. A side-on head is a
  drawn picture at one of **three fixed sizes** (1×, 1.5×, 2×), picked by thresholds on `z` (Globall: 2.2 and 3.6;
  Packing: 2.3 and 3.6). A square-on head is the round head (`head3`), which *does* scale with `z`, at a size of
  1.25–1.4 depending on the sport. So as a camera pushes in, the body grows smoothly while the head holds, then jumps;
  and a figure that turns from side on to square on swaps one head for the other at a different size.
- **Two packers are two separate drawings,** each with its own depth, layered whole (`front` says which is on top).
  An arm round a waist cannot be in front of one body and behind the other.

## Stage A — Shared: how every figure moves

### Transitions

| ID | Requirement | Check |
| --- | --- | --- |
| AN-1 | **Blend from where you are.** Every change of action blends from the figure's *current* pose (wherever the last move left it, mid-way or not) to the new one. Never from a stored start pose, never a swap. | Auto · Lab |
| AN-2 | **Eased, timed by the size of the move.** A blend eases out of the old pose and into the new one (slow-fast-slow), and takes longer the further the body has to go: a hand shift about 0.12 s, a change of stance about 0.25 s, standing to the mat about 0.4 s (tuner). The low-res stepping stays (8–12 frames a second), but the frames are taken along the eased curve, so the steps bunch at the ends and stretch in the middle. | Auto · Lab |
| AN-3 | **Blended on the skeleton, not the picture.** Two poses are mixed on the 3D rig (hand and foot targets, the trunk's lean and turn), and the elbows and knees solved again each frame, so a limb never shrinks or bends backward part-way through, as it can when 2D joint positions are mixed. | Auto (bone lengths held through every blend) |
| AN-4 | **Feet stay planted.** A foot on the ground stays where it is through a blend until the move lifts it; a change of stance is made by stepping, one foot then the other, not by sliding both. | Auto · Lab |
| AN-5 | **Turning is animated.** Facing never flips in a frame. A figure turns through the angles in between: the head first, then the shoulders, then the hips, the feet stepping round; a quarter turn about 0.2 s, a half turn about 0.35 s, longer walking, quicker in a scramble (tuner). The in-between frames are the athlete seen three-quarters on (it already draws from any side), with the round head (AN-11). | Auto (no frame where facing changes by more than 45°) · Lab |
| AN-6 | **Anticipation and settle.** A move from rest gets a small wind-up (weight shifts the other way first); a move that ends gets a settle (the hips and arms carry a touch past the end pose and come back). Sized to the move: none for a hand fight, plenty for a slam or a dunk landing. | Lab |
| AN-7 | **No two the same.** Every move that repeats in a match has at least three variants, picked by the seed and never the same one twice running, with its timing varied ±15%. Coming back to a ready pose blends from whatever came before (AN-1), so the return looks different each time too. | Auto (spread) · Lab |
| AN-0 | **Two states is not an animation.** Every figure on the screen goes through more than two shapes in every 1.5 seconds it is there: one shape is a still, two is a flip between drawings, and neither can ease, anticipate, follow through or settle. Counted, not judged: `node tools/anim-states.mjs <sport> <seed> <from> <to>` plays the broadcast at 24 frames a second, takes each figure's joints against its hips every frame, and lists every window with two shapes or fewer as a gap. A gap is unfinished work, whatever else the move does; nothing with one is called done. The small figures of Kickball's high camera are no longer a sprite sheet: each is a ten-pixel stick figure posed afresh every frame from how it is moving and what it is doing, with anticipation, squash and stretch, follow-through and eased blends (`js/ui/kbmini.js`, KB-54). The counter does not see these (they have no joints logged); they are checked by eye. Globall's far figures are still sprites. **Eight frames at least** (10 December): no change from one pose to the next, and no beat of a loop, in under 8 frames at 24 (`MIN_T`, kbplate.js): a pose given less cannot ease in, settle or be read. Keys nearer each other than that are thinned (`spaced()`), except inside an action's own keys (a delivery, a kick, a catch at the ball's arrival, a throw), which are one animation timed by the ball; a foot is in the air eight frames at least. Kickball's plate routines (the kicker, the roller, the catcher, the umpire) hold to it. **Weight at rest, a walk as a walk, the ball as a ball** (KB-60): no one stands with the feet together and the trunk tipped; a standing figure is on one leg with the hips over it and the shoulders back the other way, and shifts across with overshoot and the arms lagging. A walk on the rig is the walk's cycle (gaits.js) timed to its prints, never one held pose carried over stepping feet. A turn on the spot is stepped round, never a still pose spun on its feet. The ball stretches with speed, squashes on contact and turns as it goes; held, it is in the hands. Planted-foot drift is measured: any planted foot that moves more than 2.5 px on the picture during its plant is listed (scratch detector, `kslide`), pivots in a kick aside. | Auto (`tools/anim-states.mjs`) |
| AN-8 | **Nobody freezes.** Between moves every figure on a close camera breathes, shifts its weight or looks about; the idle blends in under the pose rather than replacing it. | Lab |
| AN-9 | **The transition bench** in `tv.html`: pick any two poses (or a move and the ready pose) and watch the blend at speed and slowed, with the frames laid side by side. | Lab |

### One scale for head and body

| ID | Requirement | Check |
| --- | --- | --- |
| AN-10 | **The head scales with the body, continuously.** A head is drawn at the same zoom as the body it sits on, with no steps by camera distance. One number per build (the head's size against the body, in the tuner) sets it for every camera. | Auto |
| AN-11 | **One head, whichever way it faces.** The profile head and the round head of an animal are the same size on the same body at the same zoom, so turning from side on to square on (or through AN-5's in-between frames) never changes the head's size. At the close cameras the round head is used throughout; the drawn profile head only where the figure is too small for the round one to read, and then scaled to the body from one large master drawing (no longer three stored sizes). | Auto · Lab |
| AN-12 | **Height scales the body, not the head.** A tall player is a longer body under the same head (DribbleHoops draws each player at their height), as people are; a tall player's head is a little smaller against them, never larger. | Auto · Lab |
| AN-13 | **Checked across every camera.** A test draws each animal on each build at every zoom from the widest to the closest camera, side on, square on and from behind, and measures the head against the body: within 8% (or a pixel, at the smallest) of the build's number everywhere. | Auto |

### Running

The run is the most seen thing on the TV and today it is one cycle at one look. Runs are made from the classic four keys
a stride (contact, down, passing, up), taken from reference (Muybridge's *Animal Locomotion* sequences of runners and
sprinters are public domain and cover most of these), and blended by speed.

| ID | Requirement | Check |
| --- | --- | --- |
| AN-20 | **A run by speed, not a run.** Walk, jog, run, sprint and all-out are one continuous blend driven by the figure's speed. As speed rises: longer stride, quicker cadence, more forward lean, higher knee and heel, bigger arm swing, the arms going from bent and loose to driving straight back. Each sport's build adds its own (a ball player's heavier, a hooper's long and loose). | Auto (pose by speed) · Lab |
| AN-21 | **The stride is the ground covered.** The cycle advances by distance travelled over stride length, so a foot on the ground stays put while the body passes over it (no skating), at any speed and any zoom. | Auto |
| AN-22 | **Starting**: from standing or a crouch, a forward drive (low, leaning, short quick steps lengthening over the first five or six) into the run. | Lab |
| AN-23 | **Stopping**, from each speed: from a jog, two easy steps; from a run, a plant and lean back over two or three steps; from a sprint or all-out, a hard braking stride, the body back, arms out, sometimes a skip step to hold it. | Lab |
| AN-24 | **Cutting** at speed: the outside foot planted wide, the hips low, the body leaning into the new direction, a crossover step out of it. The sharper the cut and the faster the run, the lower and longer it is; above a tuned angle the runner slows into it. | Lab |
| AN-25 | **Turning back** at speed: stop (AN-23) and pivot round on the planted foot, or for a short turn a drop step, then the start (AN-22) the other way. | Lab |
| AN-26 | **Diving** from a sprint: launch off one foot, body flat and arms out, land on the chest and forearms and slide, then up (Globall's keeper and headers, Kickball's catches and head-first slides). | Lab |
| AN-27 | **Backpedal and shuffle**: backing up (defenders, fielders going back on a fly) and side-stepping (a hooper's slide, a keeper across the line) are their own cycles, not a run played backwards. | Lab |
| AN-28 | **Running with the ball** blends with the run (DribbleHoops' bounce, Globall's touches): the ball's rhythm is tied to the stride, more often near a defender, further ahead in open space (AD-8, AG-14). | Lab |

### Two bodies in contact

| ID | Requirement | Check |
| --- | --- | --- |
| AN-30 | **Bodies in contact are posed as one.** Where two figures hold or hit each other (Packing's grips and holds, a tackle, a tag, a collision at the plate, a block or a strip), one pose places both skeletons in one shared space, with its **contact points** named (A's right hand on D's left wrist, A's arms round D's waist). The two are solved together, so a grip stays on the wrist through every blend and turn rather than each body moving on its own. | Auto (contacts held through blends) · Lab |
| AN-31 | **Drawn in one pass.** Both bodies are drawn into the same depth-tested layer (the athlete's spheres already are), so limbs interleave as they would: an arm round a waist is in front of one body and behind the other, and the outline goes round the pair where they touch. No whole-figure layering. | Lab |

## Stage B — Prize Packing

| ID | Requirement | Check |
| --- | --- | --- |
| AP-1 | **The pair as one** (AN-30/31): every grip, hold, slam and end state (PACKING-STATES S-07 … S-49) is a pair pose with its contact points; the moves between them blend the pair, so a hold going deeper (`hold:` to `end:`) never lets go and takes hold again. | Auto · Lab |
| AP-2 | **Turns animated** (AN-5): the walk back to the chairs and the turn to sit (B-12), the winner's turn to each stand (B-19, B-20), going round behind on the waist and arm grabs (S-07, S-10), and every change of sides on a break (S-05). | Lab |
| AP-3 | **Breaking out, then back to ready, blended.** After a break (S-04, S-05, S-06) both carry their momentum on (a stumble step, a hand down, a sprawl pushed up from) and blend from there into the crouch apart (S-02), by one of several resets picked by the seed: shaking the arms out, a hand wiped on the singlet, a step round in a half circle, a slap of the thigh, a roll of the neck. The time it takes varies. | Auto (spread) · Lab |
| AP-4 | **Hand fighting with variety** (S-01, S-02): swipes, a collar tie, wrist control, a snap down, level changes, feet circling; never a loop of the same two. | Lab |
| AP-5 | **The referee moves with the match**: circles to keep a view of the pair, drops to a knee to watch a hold and down flat at the shoulders for a pin (B-17), signals points with the arm and fingers, starts them (B-06) and waves it off with clear, eased motions; at least three ways of watching between. | Lab |
| AP-6 | **The announcers are animated at the desk** (B-14): they turn to each other and to camera, point to the screen behind, lean in on a point and back on a laugh, hands on the desk, a nod; the speaker's mouth moves; never frozen, every gesture blended. | Lab |

## Stage C — Kickball

| ID | Requirement | Check |
| --- | --- | --- |
| AK-1 | **To the wall on a deep fly.** On a fly or liner heading for the fence, the nearest outfielders run back for it. **Close** (coming down within reach just over the fence, tuned): back to the wall, a jump with the hand up at it, and now and then it is caught: **a dinger robbed** is a catch (an amendment to KR-15, its chance tuned, the report printing robbed dingers a match). **Way off**: they pull up short of the wall and turn to watch it go, hands on hips. Seen from high home and in the dinger's replay and highlights (KB-22, KB-17). | Auto · Report · Lab |
| AK-2 | **Slides start earlier.** A slide begins a tuned distance before the bag (about two body lengths) so it carries the runner into the base; the moment the runner reaches it is what the play already decided, only the start of the animation moves back. Both slides (KR-36). | Auto · Lab |
| AK-3 | **Through first and back** (KR-34, built but not seen on screen): the kicker runs on past first down the line, slowing over several strides (AN-23), turns (AN-5) and walks back to the bag if safe and stopping there, or peels off at a jog to the dugout if out. | Lab |
| AK-4 | **First base clear of the runner.** The first baseman sets a foot on the inside corner of the bag and stretches toward the throw, reaching to take it early, a long stretch (near the splits) on a close play; never stood in the runner's lane. | Auto (no overlap with the runner's path) · Lab |
| AK-5 | **Tags**: the fielder sets up at the bag, takes the throw and swipes the tag down at the runner's lead foot or hand, then braces (low, knees bent) for the runner's arrival. **Into the catcher** (KR-35): both plant and brace for the collision, a pair pose (AN-30), and the catcher absorbs it or the ball comes loose. | Lab |
| AK-6 | Base runners use the full run (AN-20–25): the start out of the box, rounding (KR-33) with the lean into it, the stop on a base, the turn back on a hold. | Lab |

## Stage D — DribbleHoops

### Dunks and finishes

| ID | Requirement | Check |
| --- | --- | --- |
| AD-1 | **A family of dunks**, not one two-handed one under the rim: two hands; one-hand tomahawk; **reverse** (backwards) and **spinning** (a 360) on an open break; a **long one from about the free-throw line** for a player with top hops on an open break; a **power dunk** to end a dominant juke in the paint. Picked by the situation and the player's hops and height, the showy ones only unmarked. Which dunk it is never changes whether it goes in (DR-14's table). | Auto (spread) · Lab |
| AD-2 | **Off the run at full speed**: the take-off carries the run's momentum into a longer, flatter flight, no stop to gather. | Lab |
| AD-3 | **The two-step gather** at speed: the ball picked up mid-stride, two long steps, then the layup or the slam (DR-16's go through). | Lab |
| AD-4 | **The alley-oop**: on the Wing play's pass over the top, a cutter who can dunk takes it in the air at the rim and finishes it in one motion; otherwise a catch and layup as now. | Auto · Lab |
| AD-5 | **The pull-up off an all-out run**: one or two hard braking steps (a hop stop) and straight up into the jumper. | Lab |
| AD-6 | **Post moves for a better look**: a forward or centre with their back to the basket in the paint can go to a **fadeaway**, a **sky hook** or a **turnaround** jumper. Taken from the post, it counts as one step better a look than the faceoff gave (covered as open, marked as covered; tuned), by the player's close shooting. The report prints post moves and their make rate. | Auto · Report · Lab |

### Defence, breaks and the bench

| ID | Requirement | Check |
| --- | --- | --- |
| AD-7 | **Defenders' feet move.** In the stance a marker slides, drop-steps and backs off as the carrier pivots, jukes or backs up; never glides with still feet (AN-21). Hands are busy: one high, one low, mirroring the ball, a swipe now and then; and they blend straight into the steal reach or the jump to block (DR-15). | Lab |
| AD-8 | **The fast break runs faster** and looks it: the sprint gait leaning well forward, the ball pushed far out ahead on the bounce and run onto. The break's speed goes up (tuned), which should give more breaks a match; the report prints breaks a match and their finishes. | Auto · Report · Lab |
| AD-9 | **Steal attempts can go out**: a tip on the dribble or a strip goes out of bounds now and then as tipped passes do (DR-11), the players chasing it to the line. | Auto · Report |
| AD-10 | **The coach close up** at dead balls out of bounds: pointing, yelling, arms out wide, clapping, hands on head, a crouch at the sideline, a stomp. Each gesture eased in and held long enough to read (about a second), two or three to a cut, the cut two to three seconds, and not every dead ball. | Auto (when) · Lab |

## Stage E — FastCar

| ID | Requirement | Check |
| --- | --- | --- |
| AF-1 | **Particles**, drawn as pixels in the scene in the six tones and through the same picture pass (the CRT and pixel look) as everything else, never laid over it. Each is let go into the world where its car was at that moment and stays there (a trail of smoke left behind a car braking, not a cloud carried along with it), growing, rising and drifting as it ages, paling and thinning out (fewer of its pixels drawn, scattered) until it is gone. How many are let go **rises and falls with what makes them, eased in and out, never switched on and off**: tyre smoke with how hard a car brakes (and the wheelspin away from the grid and out of its box, fading as it gets going); a wreck's dust with how fast it slides; its smoke building once it has stopped and dying away over the caution (FC-5); the air guns, a quick burst at each wheel in turn as the crew start work, not the whole stop (FP-3, FB-23). | Lab |
| AF-2 | **Marks left on the track**: dark streaks from hard braking, skids, wrecks, the start's launch and the pit box's, staying on the road and fading over laps. | Lab |
| AF-3 | **A shadow under every car**, offset by the track's sun, moving with it on the road and the run-off. | Lab |
| AF-4 | **Shadows on the course**: the grandstands, walls, bridges and scenery cast shadows from the track's sun (long at Sunset). A car driving into a shadow is drawn a tone darker, part way as it crosses the edge, and back into the bright as it comes out. | Lab |

## Stage F — Globall

| ID | Requirement | Check |
| --- | --- | --- |
| AG-1 | **Headers**: a jumping header (the run, the leap, the neck snapping through it); a **diving header** low and flat for a ball at waist height; **headers in traffic** on corners, two or three going up together, a pair pose (AN-30) where they meet, one winning it. Which by the ball's height and pace as it arrives. | Lab |
| AG-2 | **The goalkeeper's set**: the set position, shuffling across, dives low and high either side, a tip over the bar, a punch clear on a corner, a catch gathered to the chest, smothering at feet, coming off the line; the reaction a beat after the strike, seen. | Lab |
| AG-3 | **The goalkeeper stands out**: bright gloves (the lightest tone) and a jersey neither side wears. | Auto (kit clash) · Lab |
| AG-4 | **Tackles close up**, slide and standing, both players going down or stumbling as the tackle has them, and getting up naturally: rolling to a knee, pushing up, now and then a hand up from a team-mate; never popping back to standing. | Lab |
| AG-5 | **Pokes and steals close up**: a leg reaching in, the ball toed away, both turning to chase it. | Lab |
| AG-6 | **Jukes close up**: the step-over, the drag-back, the body feint, the cut; the marker biting (weight going the wrong way) then recovering. | Lab |
| AG-7 | **The redirect**: a player in the box stuck in the line of a low ball (a pass, a cross, a shot) sticks out a foot and turns it toward goal: a finish of its own, tuned, in the report. | Auto · Report · Lab |
| AG-8 | **Mistakes**: a miscontrol off the shin, a deflection that wrong-foots the keeper, and now and then an **own goal** off a defender's redirect; all rare, tuned, in the report. | Auto · Report |
| AG-9 | **Hand balls**: an arm in the way of a ball is a foul (GR-39), a penalty in the box (GR-41); rare, tuned. | Auto · Report |
| AG-10 | **Reactions to being hit by the ball**: a flinch, a turn away, a hand to the face, rubbing a shin; after a block or a ball struck into them. | Lab |
| AG-11 | **The bicycle kick**: off a ball popped up in the box at head height or above, the player back to goal; rare. | Auto · Report · Lab |
| AG-12 | **Wing play**: the wide forwards drive down the touchline and cross it into the middle, where the central forward or midfielder arrives in front of goal to finish it by a diving or jumping header, a leaping volley or a redirect (AG-7). | Auto · Report · Lab |
| AG-13 | **Running close up** uses the whole set (AN-20–27) with its starts, stops and cuts. | Lab |
| AG-14 | **Dribbling at a run**: a touch every three or four strides in open space, pushed further ahead at a sprint; shorter, quicker touches near a marker (AN-28). | Lab |

## Order of work

Stage A first, because it fixes most of the list at once: the blend (AN-1–5) and the head scale (AN-10–13) touch every
sport, the run (AN-20–28) is the bulk of Globall's, Kickball's and DribbleHoops' screen time, and the pair (AN-30–31)
is both Packing's fix and the base for tackles, tags, collisions and headers in traffic. Then each sport's stage; the
ones that change the rules as well as the look (AK-1, AD-6, AD-8, AG-7, AG-8, AG-9, AG-12) want a report run before
and after.

## Interpretations to confirm

1. **A robbed dinger is a real catch** (AK-1): a ball just over the fence can be caught at the wall, which changes
   outcomes and the odds a little. The other way to read it is animation only (they leap and miss unless the play was
   already a catch). Which?
2. **What "a higher percentage shot" means for post moves** (AD-6): one step better a look, for forwards and centres in
   the post. Say if it should be every player, or a fixed boost.
3. **More fast breaks** (AD-8) by making the break quicker, so more of them beat the defence back. How many a match is
   the target? Today's report has the number to start from.
4. **Wing play against GR-34**: Globall's rules say crosses are rare and a set defence cuts most out. AG-12 asks for
   wingers driving wide and crossing as a regular pattern. Read here as: more crosses when the winger is clear and a
   team-mate is arriving in front of goal; still cut out by a packed box. Say if crosses should simply be common.
5. **Which dunk never changes the odds** (AD-1); the showy ones are only chosen when the dunk is already open. Say if a
   reverse or a 360 should miss more.
6. **Head size against height** (AN-12): heads the same size on every player of a build, so tall players look taller
   rather than bigger.
7. **The round head at every close camera** (AN-11), the drawn profile head only for small figures. That changes how
   side-on players look close up in Globall, Kickball and Packing. Say if the drawn profile heads should stay at close
   range, scaled to match.
8. **The "traveling" two-step** (AD-3) read as the legal gather and two steps, never called. Say if it should sometimes
   be a travelling call.
9. **The goalkeeper's colours** (AG-3) within six tones: the lightest tone for the gloves and a kit pattern neither
   side has. Say if the keeper should have a colour of their own outside the six.
10. **Where FastCar's shadows come from** (AF-4): one fixed sun a track, shadows laid on the track once, cars darkened
    by where they are. No moving sun through the race.

## As built (December 2026)

Built and on main, with the commit that carries each:

- **Shared**: one head size against the body at every zoom and either way it faces (AN-10 – AN-13; `tests/animation.mjs`);
  Packing's eased steps and turns through square on (AN-2, AN-5); two bodies drawn into one depth pass (AN-31) and
  posed together in Packing (AN-30, through the existing pair poses).
- **Packing**: AP-1 (one pass), AP-2, AP-3, AP-4.
- **Kickball**: AK-1 (with robbed dingers: tuner `robReach`, `rob`; about 0.1 a match), AK-2, AK-3, AK-4, AK-5.
- **DribbleHoops**: AD-1, AD-2, AD-4, AD-5, AD-6 (post moves: tuner `postMove`; about 8 a match, 57% made), AD-7 (on the
  ball), AD-8 (tuner `breakOne`, `breakPush`; fast-break points 13.6 → 19.6 a match), AD-9 (tuner `stripOut`), AD-10. The
  model sheet (`node tools/tv-shots.mjs model hoopers`) shows every new move.
- **FastCar**: AF-1, AF-2, AF-4 (AF-3 was already there).
- **Globall**: AG-1, AG-2 (tip over the bar; the rest of the keeper's set as it was), AG-3, AG-4, AG-5, AG-6, AG-7,
  AG-8, AG-9, AG-10, AG-11, AG-12 (tuner `wingCross`, `redirect`, `bicycle`, `ownGoal`, `handBall`; crosses 1.0 → 3.6 a
  match, goals unchanged).

Since then, also on main:

- **Packing**: no facing ever flips in a frame any more (the chair, the result, every break-out); the referee and the
  desk animated (AP-5, AP-6).
- **The run** for the close-ups' figures (Globall, Kickball): walk, jog, run and sprint as one blend by speed, the stride
  run through by the ground covered and each frame mixed into the next (AN-20, AN-21); the start's drive, the stop, the
  cut and the backpedal (AN-22 – AN-25, AN-27), used in the celebrations, the strikes, the duels and the plays at a base.
  The hooper's run was already by speed.
- **Blends** in Globall's and Kickball's close-ups are eased (AN-2), as Packing's and the hooper's are.
- **The transition bench** in `tv.html` (AN-9): any two poses, or a run at a speed, and the blend between them.
- **The goalkeeper**: punching corners clear (tuner `keeperPunch`), and the rush off the line and the smother at feet.

Then, the state animator and take-off by distance:

- **`js/ui/animstate.js`**: an actor's moves as states, each entered by a time, so long after the last, or a check on
  the play (within so many pixels of the bag, of the ball, of the man), found on the first frame it holds. Each state
  blends out of the pose the body is actually in when it begins (AN-1), feet that are down stay on their spot of ground
  through the blend (AN-4), the shared wind-ups (crouch, lean back, draw back, dip, reach back) and the settle past a
  pose and back (AN-6), three variants of a move (AN-7), and the dive out of a sprint (AN-26).
  Used by: Kickball's slide (down a slide's length from the bag), its outfield catches (the dive out of the sprint, the
  pull-up into a catch on the run), the umpire's calls; Globall's strikes (a header leaves the grass a stride and a half
  out, a diving header goes out of the sprint further out, a shot's leg drawn back as the ball comes), the tackle (to
  ground at a slide's length from the man), the celebrations' last pose.
- **DribbleHoops take-off** (AD-2, with the game): a dunker's take-off distance is worked out in the play, from their
  hops and how fast they are coming (tuner `takeoffBase`, `takeoffHops`, `takeoffSpeed`, `takeoffMax`: up to 15 feet,
  the free-throw line, at full tilt); a break's run now stops at their gather point (`gatherFt` out from that) and the
  dunk is taken from there. The dunk's gather and take-off are timed from that distance, so the further out the longer
  the flight (and the higher); from 11 feet out it is the long one, from 8 the reverse, the spin or the tomahawk.
- **Fast breaks faster**: pushed at up to an all-out sprint (tuner `sprint`, 1.3 × running speed; `breakPush` 1.7).
  Fast-break points 20.6 a match, shots off a break 15.3.

Still open: moving the remaining keyed close-ups onto states (the celebrations' runs, the faceoff duels' carriers, the
foul replays), and variants on more of the repeated moves.

## The reference pass (December 2026)

Each sport's signature move checked against slow-motion reference video (side-on clips stepped frame by frame; the clips
and the pose-by-pose breakdowns are in the Sports Animation Pose Reference doc), and changed where the TV's version
differed from what the reference shows:

- **Globall, the shot: the knee leads.** The swing went straight from the backswing to contact, so thigh and shin moved
  as one stiff piece (part-way, the 2D mix even lifted the knee up in front). Now a `kneeDrive` key between them: the
  thigh swung through to under the hips with the shin still trailing, heel up, then the shin snapped into the ball; the
  follow-through runs two to three times as long as the swing. A low, driven shot (aimed low: `b.up` over 0.72) finishes
  `followLow`, the body kept over the ball and the leg stopping about hip height.
- **Kickball, the kick by kind.** The big follow-through with the hop off the plant foot (the reference's signature) is
  kept for the airborne kicks, a touch lower for a liner or a slice; a grounder now has a short, low finish (`KICK.low`)
  and no hop, a bunt only a push of the foot (`KICK.push`). Every kick is one of the three variants (AN-7) and has its own
  pace, ±12%. The call that follows (a foul, a whiff, a strikeout) carries the same finish on.
- **DribbleHoops, the jump shot.** The follow-through is held until the feet are back on the floor (the arm used to come
  down in the air); then the arms drop as the knees take the landing. And the rise from the dip to the release is one
  push: `keyed()` keys can be marked pass-through, so the motion no longer slows to a stop at the lift, the set point
  and the release (it eased into every key). In the jump shot, the pull-up, the fadeaway and the turnaround.
- **Packing, the takedown and the suplex.** A takedown now drops its level first (`level`: hips down, back flat, hands
  low) and then shoots (the lunge, the penetration step) before the grip, as the reference's double leg does. The
  suplex goes up through a `top:` pose, the one lifted held straight up and upside down over the arched lifter for a
  moment (a vertical suplex), and then falls. A move can now pass through any number of stops on the way (`chain` in
  `packers()`).
- **Beast Racing, the gallop.** The legs used to swing in two pairs, each hoof down half the stride, so a runner never
  left the ground. Now the gallop's four beats (the non-lead hind, the lead hind, the non-lead fore, the lead fore), each
  hoof down about a third of the stride, then a moment in the air with the legs **gathered under the belly**, not
  stretched out; spent, a hoof stays down longer and the moment in the air all but goes. The body rises and falls once a
  stride (highest in the air), the neck stretches out at full extension. The jockey, up in the irons, stays nearly level
  while the steed rocks under them (the knees take 70% of it, the feet stay in the irons), and a driving jockey's hands
  pump once a stride with the head. For the horse, the elk, the bear, the wolf, the otter and the hippo; the sprawlers,
  the fliers and the amblers keep their own.
- **FastCar, the body on its springs.** The nose dips under hard braking and the tail squats as a car launches off the
  grid or out of its box (about 2.5° and 2°: a pixel or two on the near cameras), eased in and out with what makes it, as
  the tyre smoke is; the wheels stay on the road and the helmet is carried forward and back with it.

- **DribbleHoops, the crossover** (a slow-motion breakdown of a famous one). The sell was the wrong way round: the
  weight thrown one way with the ball low in the other hand. Now the hard step goes to the ball's side, the stance about
  twice the shoulders and the hips right down, the trunk well forward, the head and shoulders leaning into it, the ball
  out wide at the knee; the sell is held, then the ball is snapped across low in front in under a quarter of the move and
  the body goes the other way off the outside foot.

- **Globall, the goalkeeper's dive** (a coaching clip in slow motion, from in front). The keeper flew flat with both
  legs straight back together. Now laid out on the side and tilted up toward the ball, both arms past the head to it,
  the far leg kicked up bent at the knee and the push leg trailing straight; down on the side (the hip and the lower
  forearm, not the belly) with the top leg still up as it comes down.

- **Beast Racing, the gate break** (slow-motion clips from the gate). Runners left the stalls in their full gallop.
  Now the first strides are short and choppy, each hoof down longer, the two hinds driving off together, and more dirt
  thrown up behind; it settles into the gallop by three and a half lengths out (`o.brk`).

- **FastCar, the pit crew** (a slow-motion pit-stop breakdown). A changer used to snap from the run straight into one
  held kneel and out again. Now the run eases down onto the knee over its last stretch and up off it as the run out
  begins, and at the wheel the work goes round as it does: gun on (the hands shaking with it), the wheel pulled off
  leaning back, the new one pushed on leaning in, gun on again. At the pit-lane camera's distance it is a few pixels, so
  mostly it reads as no snap.

- **Packing, the sprawl** (a coaching clip). The sprawl pose had the hips up and the hands off the mat, and nothing
  used it: a leg attack stopped at the grip broke apart like any other. Now a stopped leg attack is stuffed with a
  sprawl: the hands down under straight arms, the legs shot back long onto the toes, the hips dropped heavy on the
  shooter, the chest and head up; held a beat, then up off the mat.

- **DribbleHoops, the layup's finish** (a slow-motion layup in a game). The guide hand had already dropped to the chest
  as the ball went up. Now at the top, stretched tall, the ball is high in front of the forehead with the guide hand up
  on its side until the release; then that hand drops away out to the side to shield it, the shooting arm left up.

- **Kickball, the feet-first slide** (a coaching clip). The slider lay far back with one knee up and a hand trailing
  in the dirt. Now dropped into, sat on the backside in the figure four: the lead leg straight along the dirt to the
  bag, its foot up; the other folded under its knee; the trunk upright leaning back a little; both hands up in front.

- **Globall, the slide tackle** (a slow-motion clip from a game). The tackler sat up on two hands behind. Now down low
  on the hip and side, the lead leg straight along the grass at the ball and the trailing one folded under, one hand
  down behind holding them up, the other arm up for balance, the head up.

- **Packing, the single leg** (a slow-motion clip from a match). The shot went straight from the low lunge to the mat.
  Now there is the middle stage the reference shows: up off the knee with the leg trapped high between the arms and the
  head tight to the hip, the defender hopping on the other foot with a hand on the shooter's back, then run through.

- **Globall, the throw-in** (a side-on slow-motion clip). The thrower stood with both fists up. Now the ball is taken
  back behind the head with the back arched and the weight back, then whipped over from the waist, the arms following
  through down and the trailing toe dragged on the line.

- **DribbleHoops, the defensive stance and slide** (a coaching clip). The defender leant well forward over narrower feet.
  Now the feet are well wider than the shoulders, the hips lower and the chest up, one hand out low at the ball and the
  other out wide; the slide keeps that width, the feet never closing.

- **Kickball, fielding a ground ball** (a slow-motion infield clip). The fielder squatted straight down with the hands
  under the chest. Now the feet are wide, the hips back and down, the back flat and the head over the ball, the glove out
  in front on the dirt with the bare hand above it (the catcher's take, and the low end of every fielder's fit by height).

- **Packing, the sit-out** (a coaching clip). The packer on the bottom went straight from the knees to sitting. Now
  first up onto the outside foot with the hands posted on the mat, then the hips shot out forward to sit, the legs out in
  front and the hands back, out from under the top man, and up.

The list from the first pass is done. Studied since, beyond it: Packing's sprawl and single leg, Kickball's slide and
fielding, Globall's slide tackle and throw-in, DribbleHoops' defensive slide. Checked and already
right: Packing's pin (across the chest, the legs back on the toes, the head up, as a half-nelson clip has it); Kickball's
roll (a coaching clip's three deliveries, the fast roll two-handed behind the ball, the curve one-handed off the side of
it, the bouncer, each already with its own release and finish). Kickball's throws and tags and DribbleHoops' passes are
shaped by distance and by the target in the fit stage; a closer study of their poses is still open. (Packing's strikes are not wanted: it stays a
grappling sport, the other combat sports only reference for like moments.) Football (Gridiron) is next.

## More frames (December 2026)

The picture's own frame rate is up from 12 to 24 a second (`ui/tv.js` FPS; SPORTS-TV BC-7's "a few low-res frames"
now twice as many), and with it the steps the moves are taken in: Prize Packing's pose steps from an eighth of a second
to a twenty-fourth, the close-ups' keyed moves from a twelfth to a twenty-fourth. Same timing, same places: only more
of the frames between. The longest frame to draw is FastCar's, about 6 ms. And the poses that still flipped:

- **Packing's idles** move through, never switch: the walk's steps swung, the thigh slapped, the bottle raised, the
  fists pumped, the chest slapped one hand then the other, the sobs; and one idle gives way to the next over 0.3 s (the
  entrances' gestures, the resets after a break, the corner, the celebrations).
- **Globall's and Kickball's two-pose alternations** (the roar, the arms wide, the keeper slapping the grass, the duck
  and the pump at the flag, the kickers on their toes, the umpire's punch and whistle, the cheering bench: twelve of
  them) swing between their two poses through the poses between (`swing()`), and the frame cycles (the sprint, the walk
  and trot, the walk off with hands on head) mix each frame into the next (`flow()`).
- **DribbleHoops' referee** eases each signal up and back down rather than switching it.

Still stepped on purpose: the far cameras' small figures (a few drawings each, at their size).

## Judging the animation (the process, from 4 December 2026)

The process, as proposed and agreed:

1. **Reference first, per move family** (run, kick, shot, tackle, catch, celebration and so on). For each move, a short
   sheet of the key poses and their timing at 24 fps, taken from real slow-motion footage.
2. **Pose-level strips**: each move rendered at 24 fps, cropped and enlarged on the player, side by side with the
   reference keys. The broadcast-scale stills used before hide exactly what is wrong.
3. **Automatic checks, added to the tests**: joint angles within human limits, and bones that never change length;
   planted feet that don't slide; the body's weight over its feet when standing; easing in and out of every move; no
   snaps between poses.
4. **Scored by the owner**: the strips scored 1 to 5 on readability, weight, timing, anatomy and variety. Anything under
   3 goes on the fix list, with the reference frame it misses.
5. **One move family at a time, until it is signed off**, starting with the most seen: the run, then kicks and shots.
   The rig change that makes anchors and close-ups drawable at any size is part of this.

The tools: `node tools/anim-run-sheet.mjs <out.png> [paces]` (the run's strips: reference keys, before, after, at 24
fps); `node tools/anim-strips.mjs <sport> [seed] [out.png] [kinds] [every]` (every kind of key moment a broadcast has,
through the replays' cameras, cropped to the athletes at the ball); `node tools/anim-slide.mjs <sport> [seed]` (every
close-up drawn at 24 fps, every planted foot followed on the grass). The checks: `js/ui/animcheck.js` (bones, limits,
slide, balance, snaps, easing), run by `tests/anim-run.mjs` for the run family.

## The run (family 1, December 2026)

### Reference

The run is built from measured running and walking, not traced from drawn poses: the step rate and the time a foot is
on the ground by the speed (from force-plate and high-speed-video studies over 3–10 m/s, joined to a walk's below
about 2 m/s), and the angles at the key moments of the stride from motion-capture studies. Sources: Nagahara et al.'s
step regressions as summarised in PMC7595692 (steps a second 0.31x + 1.58, contact 0.78·x^−0.89 s, thigh at touchdown
and toe-off about half a radian either side of vertical); Bissas et al. 2019 (the 2017 World Championships 100 m
finalists: 4.3 steps a second, 107 ms contact, 124 ms flight, knee 145° at touchdown, trunk 81–84° from the ground);
Physiopedia's running biomechanics (knee about 20–40° at contact, about 40–45° at mid-stance, 100–130° at the top of
the swing; stance about 38% of a running stride); the walking values are the standard clinical gait figures (knee 0–5°
at heel strike, about 15° at mid-stance, about 40° at toe-off, about 60° in the swing; stance about 60% of the stride).
The figures come from those studies' slow-motion measurements; the key poses below are built from them (the sheet's
first row), not traced frame by frame from footage.

| Pace | Steps a minute | A step (frames at 24) | Foot down (frames) | Flight | Knee: touchdown / mid / toe-off / swing | Thigh: touchdown / toe-off | Trunk lean | Hips rise and fall |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Walk 1.3 m/s | 115–130 | 11–12 | 13–15 (of a 23-frame stride, both down twice) | none | 0–25 / 5–25 / 30–60 / 55–75 | 15–35 / −25–5 | 0–6° | 2–6 cm |
| Jog 3.5 m/s | 150–175 | 8–9.5 | 5.5–7 | 2.5–3 frames | 10–35 / 35–60 / 10–35 / 100–135 | 20–40 / −35 to −10 | 3–10° | 4–10 cm |
| Run 5 m/s | 175–205 | 7–8 | 4–5 | 3 | 10–35 / 35–60 / 10–30 / 115–145 | 20–40 / −40 to −15 | 4–12° | 3–9 cm |
| Sprint 9 m/s | 245–275 | 5.2–5.8 | 2.3–3 | 3 | 10–40 / 35–60 / 10–30 / 125–155 | 25–45 / −40 to −15 | 5–15° | 2–8 cm |

Key poses, each at its share of the stride from touchdown (the sheet places them at their frames): touchdown; mid-stance
(the knee bent most, the hips lowest in a run, highest in a walk); toe-off (the push ending on the ball of the foot,
about 55° to the ground); the swing with the knee folded highest (a walk's foot a hand off the grass, a sprinter's heel
up under the seat); the next touchdown, the thigh already sweeping back so the foot lands at the speed of the ground.

### What was built

- **`js/ui/runcycle.js`**: one cycle for every pace, from the reference. The planted foot stays on its spot of ground
  while the body passes over it (the ball of the foot holds; the heel rolls up onto it, the ankle coming forward and up);
  the bones are one length at every frame; the hips ride a walk's vault or a run's bounce, never higher than the legs on
  the ground reach; the swinging foot follows a path from toe-off to touchdown matched to the stance at both ends (no
  skid as it lands, no jump as it leaves), never through the grass. `runner()` runs it at a changing pace: each foot put
  down where its swing lands and held there until it leaves, however the runner speeds up or slows; the steps quicken
  and shorten pulling up (the cadence follows the speed down a moment late, so nobody hangs in the air braking);
  setting off from a pose, the feet start where they stand.
- **The rig** (`athlete.js`): a pose can say it puts itself on the ground (`free`: not stood back down on its lowest
  point, so a run's flight is a flight) and how each planted foot is pitched (the toe on the grass with the heel up).
  `mix()` keeps those marks between two runs; `sized()` no longer stretches a run's stride.
- **Blends** (`globall.js keyed()`): out of a run into a move, the feet that are down stay on their spots while the
  body carries on over them, and step (lifted) into the move's places once it has stopped; between two still poses a
  foot that moves is stepped, lifted on the way, not slid.
- **Every run on the air**: Globall's celebrations at a celebrating sprint (5–6 m/s, they were 2 m/s), their teammates,
  the substitutions, the duels and the foul replays (restaged on the grass at real pace, the camera running with them
  and pulling up after the contact), the pulled-up miss and the walk off, the kick-off; Globall's field players (their
  strides by the ground each covers in the play); Kickball's runners home and through first, the charge at the plate,
  the bench out, the fly run down (now 4–5 m/s), back to the fence, the next kicker, the walk off and to first, the
  manager's walk, and its field runners; Grid Iron's players (at their own leg length, the stride by the ground each has
  covered); DribbleHoops' hoopers (the same cycle at the hooper's leg length).
- **The close-up's grass** now pans exactly with the players standing on it (it went by half as fast again as they
  did, so every close-up runner skated).

### The automatic checks (tests/anim-run.mjs)

AR-1 the cycle at twelve paces from 0.4 to 8 m/s (bones, limits, planted feet, pops and jerks); AR-2 starts, stops and
changes of pace; AR-3 the timing and the angles against the table above; AR-4 the stand the run starts from and stops
in (the weight over the feet); AR-5 the blends into and out of the run (eased, no snaps, the feet held); AR-6 the runs
in Globall's and Kickball's close-ups as broadcast (a planted foot within a pixel of its spot, frame to frame); AR-7
Grid Iron's and DribbleHoops' runs at their own scale.

Measured (before → after): a planted foot's slide in the cycle, 1.6–3.8 pixels a frame at the close-ups' scale → 0;
the bones, thigh 2.9–6.3 and upper arm 1.0–6.3 units over a stride → one length; in the close-ups, the worst planted
foot in a celebration 36 px a frame (a sliding teammate, the grass's parallax), in a substitution 22 px, in a duel
15 px → under a pixel (0.3 px in the celebrations; the duels 2 px where the marker sets himself, RF-4).

### The strips and the scoring sheet

`tools/anim-run-sheet.mjs`: per pace (1.3, 3.5, 9 m/s) three rows of 24 frames (a second): the reference keys at their
frames, before, after; the grass's marks go by at the runner's pace and the bar under a frame is lit where a foot is
down. `tools/anim-strips.mjs` shows the runs where they fall in each sport's key moments.

To score (1–5; under 3 goes on the fix list with the reference frame it misses):

| Strip | Readability | Weight | Timing | Anatomy | Variety | Note |
| --- | --- | --- | --- | --- | --- | --- |
| Walk 1.3 m/s, after | | | | | | |
| Jog 3.5 m/s, after | | | | | | |
| Sprint 9 m/s, after | | | | | | |
| Globall celebration run-in | | | | | | |
| Kickball run through first | | | | | | |
| Grid Iron carrier | | | | | | |
| DribbleHoops break | | | | | | |

### The run: fix list (open)

- **RF-1** a run pulled up into a move (the shush): the far arm changes pace at the key (AR-5). The blend starts while
  the arm is mid-swing; it should start from the swing's own end.
- **RF-2** away from a stand: the near knee jerks at the first full stride (AR-5), as the setting-off blend hands over
  to the run.
- **RF-3** Kickball's slide into a base: the foot comes down 1.3 px from its swing's path as the slide starts (AR-6;
  animstate.js's plant, which is the slides' own blending).
- **RF-4** the duels: the marker setting himself holds his feet to 2 px (the run's checks pass; the jockeying is the
  tackles family's).
- Found by the slide survey and belonging to the next families (kicks and shots; tackles and slides; catches and
  throws), listed here so they are not lost: the strike's run-up is 1.4 m/s (a walk) and its plant slides 12 px; the
  punt's two steps slide 2.5 px; a Kickball fielder's legs swap in one frame going from the reach to the tag; the
  kicker turns from square on to side on in one frame setting off for first; the gutted shooter turns round in one
  frame. The rig change for anchors and close-ups at any size is still to come with them.

## The sport rig (step 1 of the rig process, December 2026)

The process changed on 4 December 2026, ahead of the kicks. The 11-point flat skeleton cannot copy a reference's poses with enough nuance, so the work now runs in four steps:
1. **A rig** for sport poses: anatomically shaped, built on athletes' bodies, with joints that bend the way a body bends. It should be detailed enough for the task, and no more complex than that.
2. **Starting poses** on the rig, each compared to independent references and passed or failed with reasons.
3. **Animation principles** applied to the passed poses, then recaptured and judged again: squash and stretch, anticipation, follow-through and overlap, arcs, and slow in and out.
4. **Polish**, with final notes on anything still missing.

### What the rig is (js/ui/body.js)
- **Space.** The rig works in 3D body space: x forward, y up, z to the right. Every joint carries a frame (three axes), and angles are in degrees.
- **Proportions.** Segment lengths are shares of standing height, from the standard anthropometric tables (Winter): thigh .245, shin .246, foot .183 split into heel, ball and toes, pelvis, two spine segments (lumbar .115, chest .16), neck, head .13, clavicle, upper arm .186, forearm .146, palm and fingers. A unit is a body's height over 23.
- **Joints and their ranges.** The ranges in `LIMITS` are a fit adult's active range of motion, and every pose is held to them. Each joint turns about the axis a real one does:
  - hip: flex, abduct, rotate
  - knee: a hinge, 0–155°
  - ankle: flex, plus inversion and eversion
  - toes: bend up at the ball
  - spine: lumbar and chest, each flexing, side-bending and twisting
  - neck and head
  - clavicle: elevate and protract (so a reach lifts the shoulder)
  - shoulder: flex, abduct, rotate
  - elbow: a hinge
  - forearm: pronation
  - wrist: flex and deviation
  - hand: shapes (relaxed, open, fist, spread, grip, point)
- **The rest stance.** An athlete's relaxed stand rather than a T-pose: a slight forward pelvic tilt, soft knees and elbows, and palms facing the thighs.
- **Writing a pose.** A pose spec names only what differs from rest. Sided joints take one value for both sides or `{L, R}`. `spine` and `look` spread over their segments the way a real spine shares a bend.
- **Squash and stretch.** These are built in from the start: `stretch[segment]` scales a bone's length, and the drawn width thins by 1/√k, so volume reads as kept. Step 3 uses this.
- **Reaching.** `legTo` and `armTo` are two-bone IK: they put an ankle or a wrist on a point, choosing the knee's or elbow's direction, so a planted foot can be held while the body moves.
- **Shape.** Each bone is drawn with the muscles that give it its outline at the TV's sizes:
  - thigh: glute, the quads (including the vastus medialis teardrop), hamstrings, adductors, kneecap
  - shin: the calf's two heads, soleus, Achilles, tibialis
  - foot: heel, ball and toes
  - trunk: rows tapering from chest to waist, plus lats, pecs and traps sloping from the neck
  - arm: deltoid cap and heads, biceps, triceps, forearm
  - hand: palm, fingers and thumb
- **Builds.** Each sport has its own build: Globall (the base), Kickball (heavier chest and arms), Hoops (taller, 25.5 units, longer limbs), Gridiron (broad shoulders and legs) and Packing. Each changes lengths and widths rather than its joints.
- **Drawing.** The rig draws through the athlete renderer's compositing pass (`draw3` in athlete.js: shading, the shadow line between parts, and the far side drawn darker), so the new body sits in the same picture as everything else. The head is a placeholder until the sports pass their animal heads in (`head3`).

### Its checks (tests/body.mjs)
- **BR-1:** bones keep their lengths over 100 random poses.
- **BR-2:** every pose is held to the ranges.
- **BR-3:** an ankle and a wrist reach where they are asked (within 0.01 units).
- **BR-4:** the two sides mirror.
- **BR-5:** each build has an athlete's proportions: hip joint about 0.53 of height, shoulder about 0.8, crown at the height, fingertips at mid-thigh.
- **BR-6:** every build draws from every side at the TV's sizes.

### The sheet (tools/rig-sheet.mjs)
`node tools/rig-sheet.mjs out.png [build]` draws:
- the rest stance from five sides, and at the close-up and wide sizes;
- each joint family through its range: knee up, leg back, squat, on the toes, arm up, arms out, elbows bent, bent over, arched, twisted, side bend, lunge and the hands' shapes;
- the five builds.

### Open on the rig
- The sports still draw the 11-point athlete. The new rig stands alone until steps 2–4 pass, then replaces it family by family.
- The hands are small at the TV's sizes and read as shapes rather than fingers.
- Side-on, the trunk reads a little shallow at close-up size.

## Step 2: starting poses (December 2026)

The first family's key poses are posed on the rig and judged against measured references (`tools/rig-poses.mjs`; held by BR-7 in `tests/body.mjs`). There are nine of them:
- **Stand:** the upright stand and the athletic ready stance.
- **Sprint:** touchdown, mid-stance, toe-off and flight, at maximal speed.
- **Jog:** touchdown, mid-stance and toe-off.

### References
The poses are held to numbers measured on real athletes. Each range is the study's mean ± 2 SD unless noted.

- **The sprint.**
  - Haugen et al., Frontiers in Sports and Active Living 2019 (79 sprinters):
    - touchdown: thigh 33.0 ± 3.6° ahead of vertical, shank 5.3 ± 3.2°, knee bent 27.7 ± 5.6°;
    - toe-off: thigh −28.7 ± 3.6°, shank −53.3 ± 2.9°, knee bent 24.6 ± 4.8°;
    - swing: the thigh at the other foot's touchdown 4.1 ± 8.6°, the knee's deepest bend 148°, the thigh's highest 70.3 ± 4.6°;
    - mid-stance: 13.6° more knee bend over the support, so 41° at its deepest.
  - Bissas et al. 2019 (the 2017 World Championships 100 m finals): trunk lean 6–9°.
  - The JHK verification study of elite sprinters: at the knee's highest point, the knee is bent 95 ± 7°.
  - The arms appear in none of these studies. They are held to the coaching norm (front hand to about shoulder height, elbow about 90°; back arm behind the hip, elbow 110–140°), in wide ranges marked as coaching.
- **The jog:** Physiopedia's running biomechanics, the same source as the run family's table.
- **The stands:** PMC4951090, table 3.
  - Upright: knee 7–10°, hip 14–15°, trunk 9.7°.
  - Squat (athletic) posture: knee 41–43°, hip 43–44°, trunk 25°.

### How a pose is judged
1. **Posed to the reference.** `fit()` brings each named measure (thigh, knee, foot, trunk, upper arm, elbow) to its target using the joint that makes it, and leaves the rest of the pose to the animator: the chest's twist against the hips, the head, the hands, the hips turned out.
2. **Measured back off the skeleton** the way the studies measure: side on, a segment's angle from vertical, forward positive. Each measure is compared with its range.
3. **Fails on any of these:**
   - a joint the reference asks to go past its range (the angle `fit` asked for, before `pose()` holds it);
   - a foot off the ground that should be on it, or the reverse (both feet off in flight);
   - in a still pose, the weight (Dempster's segment masses) not over the feet; for the ready stance, over the front half of them;
   - in a still pose, a knee inside its ankle seen from in front (the knock-kneed collapse coaches correct).
4. **Judged by eye.** Each cell has three panels: the reference's figure drawn from its own numbers (lines, not the rig), the rig, and the two laid over each other. The poses are also drawn from three-quarter, in front and behind, to catch what side-on hides.

### Verdicts
All nine pass after two fixes:

| Pose | Verdict | Notes |
| --- | --- | --- |
| Stand | Pass | Knee 4°, hip 6°, trunk 4°: inside the upright range but at its upright end. The weight is over the feet. |
| Ready | **Failed, then passed** | The first try had the knees 1.4 units inside the ankles seen from in front (knock-kneed). Turning the hips out 12° tracks the knees over the toes. The hands were first reaching out at chest height like a sleepwalker; they were dropped to in front of the hips. |
| Sprint touchdown | Pass | Thigh 33°, shank 5°, knee 28°, landing on the ball of the foot. The swing heel is folded up behind the seat. |
| Sprint mid-stance | Pass | Knee 47° (was 41°; moved in step 3, see below), the swing heel under the seat at 145°. |
| Sprint toe-off | Pass | Thigh −26°, shank −48°, foot pitched 60° onto the ball (was −29°, −53°, 52°; moved in step 3, see below). The front knee is driving. |
| Sprint flight | Pass | Front thigh 70°, knee bent 95°; both feet off the ground. |
| Jog touchdown | **Failed, then passed** | The swinging foot pointed its toe up behind the runner (the ankle was posed as for the stance). In early swing it hangs relaxed, pointed, so it was fixed to −25°. |
| Jog mid-stance | Pass | Knee 40°, foot flat. It needs 32° of loaded ankle bend. |
| Jog toe-off | Pass | Thigh −22°, knee 22°. |

### Changes to the rig from this step
- The ankle's range up was 30°: the active range, unloaded. A shin loaded over the foot goes further (the weight-bearing lunge test, about 40° in athletes). Mid-stance needs it, so the range is now −55 to 40.
- The rig reaches every reference angle without passing a joint's range.

### Seen but not failed (for steps 3 and 4)
- The head is still the placeholder blob. Which way it looks reads poorly; the sports' heads come in when the rig goes into them.
- The hands read as mittens at this size.
- The chest's twist against the hips (14–16° in the sprint) barely shows side on. It shows from three-quarter.
- The stand's trunk is at the upright end of its range. A touch more forward carriage would read more athletic.

## Review before step 3 (4 December 2026)

- **The rig's parameters** are in `docs/RIG.md`, generated from the rig by `node tools/rig-params.mjs`. It covers:
  - every joint: its parent, what it is, the order its turns are applied in, what each turn means, its range and its rest value;
  - the landmarks;
  - every bone's length by build;
  - the flesh by build;
  - the simplifications open for review.
- **The heads.** The twelve animal heads go on the rig's neck and turn with it. The sheet (`node tools/rig-sheet.mjs out.png heads`) shows each from the side, three-quarter, front and behind, looking up, and turning.
- **The frame rate for step 3.** The motion is made and captured at 60 frames a second first. The strips and the checks (snaps, easing, slide, arcs) run at 60, so the curves between the poses are judged with nothing hidden between frames. It is then tapered back to the frames the animated poses are shown at: the picture's 24, with poses held where the style wants a hold. The 60 and 24 versions go side by side, so anything lost in the taper shows.
- **The heads, after review (4 December 2026).** The owner's notes on the heads sheet:
  - the scale was better at angled shots than side on;
  - the eel and the cod were far too big;
  - the olm was too big and sat too far back: its drawing has a nub at the back of the head running down into the shoulders, and its frill sits further forward;
  - the asp sat back the same way and was too small;
  - the emu's head was made tiny by the height of its neck;
  - the heads should match in volume, not fill the same box.

  The cause: heads were sized so that their height in the round matched the height of their side-on drawing. A tall drawing (the eel, the cod) gave a big head, and a long neck (the emu) gave a small one. Measured as volume above the neck, they ranged from 7 cubic units (the emu) to 113 (the cod), sixteen times apart.

  What changed:
  - Every head is now sized to the same volume, 32 cubic units (`HEAD_SIZE.volume` in packing.js, measured by `roundVolume` in heads3d.js). The side-on drawings are scaled to stand as tall as their own head in the round (`headScale(z, animal)`), so AN-11 still holds.
  - The olm has its nub down into the shoulders, its head runs forward from the nub, it is a little shorter and fuller, and its gills fan out from just behind the eyes.
  - The asp's head is out in front of its short neck.
  - The emu's head is half again as big, and its neck extends up with it.
  - This applies in every sport, not only on the rig. BR-6 holds the volumes equal.

## Step 3: animation principles (December 2026)

The passed starting poses are made into motion on the rig. They are made and captured at 60 frames a second, then tapered to the picture's 24. The motion is built in `js/ui/bodyanim.js`; the takes, checks, strips, arcs and videos come from `node tools/rig-anim.mjs <dir> [gait]`, and BR-8 holds them.

Two gaits: the sprint at 9 m/s and the jog at 3.5 m/s. Each is one stride, with the second step the first mirrored. Each is shown in four takes:
1. **Before:** the keys mixed straight from one to the next (poses to poses), at 60.
2. **After:** the principles applied, at 60.
3. **After at 24:** the same motion sampled straight at 24.
4. **Tapered at 24:** the frames laid so every key lands on one.

### The principles, as built
- **Timing.** Every key sits at the measured moment of the stride:
  - touchdown at 0;
  - mid-stance at 45% of the contact;
  - toe-off at the contact time (sprint 0.110 s, jog 0.256 s);
  - the sprint's knee-highest a quarter of the way into the flight.

  The stride is 0.458 s for the sprint and 0.750 s for the jog.
- **Weight and gravity.** In the air the hips follow a thrown path under gravity, from the height they leave the ground at to the height they land at. On the ground they follow a curve through the stance keys that meets the flight path at its own speed, so there is no jolt at touchdown or toe-off. The hips rise and fall 6.8 cm in the sprint (reference 2–8) and 4.6 cm in the jog (reference 4–10). Before this, a mixed flight key dropped the hips 19.5 cm.
- **The planted foot.** The foot rolls heel to ball to toes on one spot of ground, its footprint. The body travels exactly as far over it as the leg's geometry allows (0.91 m sprinting, 0.84 m jogging), and the rest of the stride is in the air. The leg reaches to the footprint every frame. Measured slide: nothing. Nothing goes under the ground.
- **Slow in and out.** Each angle runs through its keys on a curve that never overshoots a key. Where an angle turns back at a key it slows to rest there; where it carries on, it carries on without a corner.
- **Arcs.** The legs' angles during contact (the leg reaching to its footprint) are taken back into the same curves, so the foot lands and leaves at the speed the leg is moving. A late-swing accent straightens the swinging knee just before touchdown (sprint 8°, jog 10°), so at the touchdown it is already bending rather than turning. Corners are measured as each path's peak acceleration round the hips, as a multiple of its average:

| Path | Sprint before | Sprint after | Jog before | Jog after |
| --- | --- | --- | --- | --- |
| Head (crown) | ×5.7 | ×3.0 | ×10.0 | ×3.1 |
| Wrists | ×3.1 / ×3.4 | ×2.3 / ×2.3 | ×8.4 / ×6.3 | ×2.9 / ×2.6 |
| Ankles | ×3.8 / ×3.0 | ×3.5 / ×3.5 | ×6.9 / ×11.3 | ×4.9 / ×4.9 |
| Knee | ×5.8 | ×4.8 | ×13.0 | ×10.8 |

- **Overlap and follow-through.** The loose parts trail what drives them:
  - the chest's turn trails the hips by 8 ms;
  - the neck trails by 12 ms and the head by 22 ms;
  - the elbow trails by 14 ms, the forearm by 22 ms and the wrist by 30 ms.

  So the hands whip through the bottom of the swing and settle into its ends, and the head rides the body rather than being fixed to it.
- **Squash and stretch.** The rig's segments shorten as the body takes its weight and lengthen as it drives off and flies. The flesh on a segment thins as it stretches, so its volume reads as kept. In the sprint:
  - mid-stance: lower back 0.95, chest 0.97, stance leg 0.98;
  - toe-off: lower back 1.02, push leg 1.03;
  - flight: lower back 1.03, chest 1.02.

  The jog uses about half as much.

### The poses moved in this step
Made into motion, the sprint's first toe-off key put the hips 9 cm lower than at touchdown, and lower than at mid-stance. A body that leaves the ground rising can't do that, so the stance had to bend the knee again late and then snap it straight. Two keys moved, both still inside their reference ranges, and step 2's checks still pass:
- **Toe-off:** thigh −26° (reference −28.7 ± 3.6), knee 22° (24.6 ± 4.8), shank −48° (−53.3 ± 2.9, at the edge of the range), foot 60° onto the ball (reference 40–65).
- **Mid-stance:** knee 47° (41 ± 8).

Now the hips are lowest at mid-stance, and toe-off is as high as touchdown.

### The taper to 24
- **The jog** samples straight at 24 with every touchdown, mid-stance and toe-off within a quarter frame of one.
- **The sprint, sampled straight,** has its foot down for 2.6 frames. Its stride is exactly 11 frames, so the same moments are missed every stride: one foot's toe-off (15 ms off), and the other foot's touchdown (20 ms off).
- **Tapered,** the frames are laid so each key lands on one. Touchdowns come first, then toe-offs, mid-stances and flights, as many as fit a frame apart. No key moves more than half a frame, and the frames between are spread evenly. Every touchdown and toe-off is now on screen, and the steps run 5 and 6 frames alternately.

### Verdict
- **The jog passes:** planted, no slide, the hips in range, fewer corners on every path, fewer snaps than before (53k against 72k °/s²), every key caught at 24.
- **The sprint passes, with one item for step 4:** planted, no slide, the hips in range, fewer corners on the head and hands.
  - The open item is the stance knee at toe-off. Reaching to the footprint, it straightens in the last 20 ms of contact (about 1150°/s, about twice the measured rate), then turns at toe-off. That is the largest snap in the take: 149k °/s², against 141k before (at the toes).
  - Moving mid-stance between 35% and 50% of contact doesn't change it. It needs the heel to start rising earlier in the stance, so the knee straightens over the second half instead of the last fifth.
  - The ankles' paths are no smoother than before (×3.5 against ×3.8 and ×3.0), for the same reason.

## The four gaits: walk, jog, run, sprint (December 2026)

The owner's notes on step 3: the run "can be with more weight but is definitely looking good". In the end there are four moves (walk, jog, run and sprint), each distinct and each at the pace of its kind.

Each gait has its own key poses, each judged in step 2 against its own references. Each runs at its own pace, with the step rate and contact time measured at that pace (`runcycle.js`):

| Gait | Pace | Steps a minute | Stride | Foot down | In the air | Both feet down | Hips rise and fall (reference) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Walk | 1.3 m/s | 123 | 0.972 s, 1.26 m | 0.581 s | never | 0.095 s each step | 3.4 cm (2–6) |
| Jog | 3.5 m/s | 160 | 0.750 s | 0.256 s | 0.119 s | never | 5.1 cm (4–10) |
| Run | 5 m/s | 188 | 0.639 s | 0.186 s | 0.133 s | never | 7.1 cm (3–9) |
| Sprint | 9 m/s | 262 | 0.458 s | 0.110 s | 0.119 s | never | 7.6 cm (2–8) |

### What makes them distinct
- **The walk** is the only gait with no flight. Both feet are on the ground for about a tenth of a second at each step: the leading heel strikes with the knee straight and the toe up, while the trailing foot is still on its toes. The body vaults up over the planted leg (hips highest at mid-stance, lowest between the steps), the trunk stays upright (3°), and the arms swing loose (elbows 18–25°).
- **The jog** lands on the heel or midfoot with a short, low stride. Its flight is short, its knees and arms are soft, and the trunk leans 6°.
- **The run** lands on the midfoot. The swinging knee comes up to 55° of thigh, the arms drive at about 90°, and the trunk leans 7°.
- **The sprint** lands on the ball of the foot, under the body. The knee drives up to 70° of thigh, the heel comes up under the seat, the arms pump from the shoulder, and contact is the shortest of the four.

### The walk's keys
Step 2's references are the standard clinical gait figures (Perry and Burnfield; Winter). The four keys:
- **Heel strike:** both feet down.
- **Loading response:** the other foot's toe-off, both feet down.
- **Mid-stance.**
- **Terminal stance:** the heel rising.

All four pass. The trailing knee in the two double-support keys is solved so both feet meet the ground. It lands at 13° and 35°, inside the 10–40 and 30–48 ranges. (The heel strike's thighs were moved to 21° and −15° when the walk went into the games; see "Into the games" below.) A walking foot clears the ground by only 1–2 cm at mid-swing (Winter's minimum toe clearance), so the walk's swing is held to that rather than the runs' 2 cm.

### The run's keys
Touchdown, mid-stance, toe-off and flight, from the run family's table at 5 m/s. All four pass. The mid-stance knee is 40° (35–60), set so the hips' rise and fall stays inside its reference.

### What changed in the motion
- **Both feet down.** A cycle now knows which feet are down at each key, and a walk's stance runs over the end of the stride. Each foot's footprint is held from its touchdown to its toe-off. Between those, the body travels exactly as far as that leg's geometry allows, eased from one footprint to the next. Where a straight leg can't reach its footprint, the hips come down to where it can, so a walking foot never lifts.
- **Weight.** The body now shows the load coming on, more the faster and harder the gait lands:
  - At touchdown, the lower back folds a little over the landing (2–3° in the runs).
  - Just after mid-stance, the shoulders sink (5–8° at the collarbones) and the head nods (4–6°).
  - The trunk and stance leg compress more at mid-stance: the lower back to 0.93 in the sprint, about 0.95 in the run, 0.96 in the jog and 0.985 in the walk.

  These are swells: each rises and falls smoothly over about an eighth of the stride. As single in-between keys, they put sharp corners in the head's path; as swells, the head's path is smoother than before in every gait.
- **The walk's foot is picked up** just after toe-off: the knee folds 20° further and the toe comes up, so it clears the ground. Without this it dragged 8 mm into the grass.

### The four, before and after (at 60)
Corners are each path's peak acceleration as a multiple of its average.

| Gait | Head path corner | Wrist path corner | Worst snap (°/s²) |
| --- | --- | --- | --- |
| Walk | ×13.2 → ×2.1 | ×6.4 → ×3.2 | 50k → 35k |
| Jog | ×10.0 → ×2.1 | ×8.4 → ×2.8 | 72k → 54k |
| Run | ×7.5 → ×2.2 | ×3.5 → ×2.3 | 111k → 133k |
| Sprint | ×5.7 → ×2.0 | ×3.1 → ×2.5 | 141k → 148k |

None of the four slides, goes under the ground or leaves a joint's range. BR-8 holds all four.

### Still open, for step 4
- **The run's and sprint's stance knee.** It straightens in the last fifth of contact, then turns at toe-off. That is the snap, and it is slightly worse than the straight mix's. It needs the heel to start rising earlier in the stance.
- **At 24 fps,** the run and the sprint need the taper to show every touchdown and toe-off. The walk and the jog land their keys within a frame without it.

The video `gaits.mp4` (from `node tools/rig-anim.mjs <dir>`) shows the four side by side at their own paces, with the ground going by under each at its pace. There are also tapered-to-24 and quarter-speed versions.

### Exaggeration with speed (after review, 4 December 2026)
The owner's note: the body had no lean, and the legs didn't stretch more as the speed rose. Going faster looked like the same body sped up, not a change the whole body makes.

Exaggeration (the principle) is now applied on top of the measured poses, scaled by the gait: walk 0, jog 0.35, run 0.65, sprint 1 (`EXAGGERATE` in tools/rig-anim.mjs). The starting poses still pass their references; the exaggeration is applied as they are made into motion:
- **Lean:** the trunk tipped a further 7° into the run and the pelvis 4°, with the thighs kept where they were. The head is held level against the lean, so the eyes stay on the way ahead.
- **Reach:** at toe-off the stance thigh is driven 7° further back. In the flight the swinging thigh is 8° higher and the trailing one 5° further back. At mid-stance the heel folds up to 10° higher under the seat, short of the knee's last 5°.
- **Stretch:** at toe-off the push leg lengthens 5%; in the flight the reaching leg lengthens 5% and the trailing shin 3%.
- **Arms:** the swing from the shoulder is 35% wider.

Measured over a stride at 60:

| Gait | Trunk lean (mean) | Thighs, back to front | Hips rise and fall |
| --- | --- | --- | --- |
| Walk | 3° | −10° to 27° | 3.0 cm |
| Jog | 10° | −23° to 36° | 5.0 cm |
| Run | 14° | −26° to 60° | 6.3 cm |
| Sprint | 18° | −33° to 78° | 7.0 cm |

The sprint's lean is about twice the measured top-speed lean (6–9°, Bissas). That is deliberate: it is the exaggeration that reads as speed on a small picture.

The walk's heel strike was also shortened to the real step length at 1.3 m/s (0.63 m): thigh 23° and −12°. Its trailing leg was too long for the step and had to fold forward to reach the ground.

The sheet `gaits-keys.png` sets the four gaits' key poses side by side, one row each.

## Step 4: polish, and the final notes on the gaits (December 2026)

### What was polished
- **The flight's key moved later.** The knee-highest key now sits 40% of the way into the flight (it was 25%). Earlier, the trailing knee had to fold from 22° to 70° in 30 ms, about 2400°/s, well past what is measured. The worst snap fell from 139k to 89k °/s² in the run, and from 164k to 109k in the sprint.
- **The front hand kept off the face.** Leaning into the sprint brought the front fist up in front of the snout. The swing is now wider at the back (35% at the sprint) than at the front (10%), and the front arm is held 80% of the lean lower, so the hand comes to the chin.
- **The hips' path checked for jumps.** Every gait is measured for the sharpest change in the hips' vertical speed:

  | Gait | Sharpest (m/s²) |
  | --- | --- |
  | Walk | 32 |
  | Jog | 10 |
  | Run | 10 |
  | Sprint | 53 (a landing's jolt, about 5 g) |

  BR-8 holds it under 80.
- **Tried and dropped: the stance leg as a strut.** The idea was for the stance leg to bend on its own curves while the hips ride on it, instead of the leg reaching for a footprint under the hips' path. It took the knee's snap out, but the hips then dropped 0.6 units in the last 40 ms of contact and jumped up into the flight, up to 950 m/s². The reaching leg with the retimed flight is better on both counts.

### Final notes: what is still missing
1. **The knee at toe-off is still the sharpest moment in the run and the sprint** (89k and 109k °/s²), about the same as the straight mix. It is in the keys themselves: the knee is straightest at toe-off and folds straight after. A curve through the keys can soften it but not remove it without changing the toe-off pose.
2. **The lean reads less at touchdown than at toe-off and in the flight.** The chest's twist and the raised front arm cover it. The trunk is measured at 19° at the sprint's touchdown, but on the picture it looks nearly upright. Less chest twist at touchdown, or the front arm lower there, would show it.
3. **In motion, the walk's trailing leg folds forward of its key at heel strike.** Its thigh is about 0° where the key (and the reference) has −12°. The footprint left by the last step is closer than the key's geometry wants, so the leg folds to reach it. The key needs to match the step the footprints actually make.
4. **The sprint's mid-stance reads cramped side on.** The heel is folded up under the seat and both arms pass the trunk at the same moment.
5. **No secondary motion in the heads.** The animal head rides the neck, but ears, snouts, frills and horns don't lag or bounce.
6. **The hands are shapes,** not fingers, at this size.
7. **The arms swing straight forward and back.** A real sprinter's arms cross a little toward the middle in front, and a walker's hang a little out; the rig can do both, but the keys don't use it yet.
8. **No transitions yet** from one gait to the next: speeding up from a walk into a jog, run and sprint, slowing down, starts and stops. Each gait is its own cycle; going between them is the next piece. The old run's starts, stops and cuts (`runcycle.js`) are the model.
9. **The new rig is not yet in the sports.** Every sport still draws the old 11-point athlete. Putting the rig in, gait by gait, comes once these are signed off.

## The final notes, worked through (December 2026)

| # | Note | What was done | Where it stands |
| --- | --- | --- | --- |
| 1 | The knee at toe-off, the run's and sprint's sharpest moment | Tried carrying the knee's curve through its turn (no slope forced to nought at the toe-off): no better (sprint 119k against 109k °/s²). Tried, in the step 4 pass, a stance leg bending on its own curves: the hips jumped. | **Open.** It is in the keys: the knee is straightest at toe-off and folds at once. Still 89k (run) and 109k (sprint), the same as the straight mix. Softening it means a toe-off pose with the knee still straightening as the toes leave. |
| 2 | The lean hidden at touchdown | The chest's twist at touchdown reduced (sprint 14° → 6°, run 10° → 5°, jog 8° → 4°), so the trunk shows its lean side on. | Done. |
| 3 | The walk's trailing leg folding forward at heel strike | The heel strike's step set to what the footprints make at 1.3 m/s (the leading thigh 18°, the trailing −12°; the mid-stance knee 3°). In motion, the trailing thigh is now −13° (it was 0°; reference −22 to −8). The hips now vault smoothly twice a stride, 3 cm, highest just short of the straight leg's reach over the foot (a walk's hips were lumpy, eased through four keys). A swinging foot that would brush the ground is cleared at the ankle first, then the leg. | Done. The walk's hips rise and fall 3.0 cm (reference 2–6). |
| 4 | The sprint's mid-stance cramped | The arms lead the legs a little at mid-stance (sprint 22° / −26°, run 12° / −14°), so they are not both passing the trunk at once. | Done. |
| 5 | No secondary motion in the heads | The heads' soft parts swing on their roots, lagging the head's rise and fall by 35 ms (`SOFT` in heads3d.js; head3's `sway`): the owl's tufts, the hog's, fox's and bat's ears, the ant's and fly's antennae, the olm's gills, the eel's and cod's fins, the asp's tongue. They swing about a quarter of a radian per m/s of the head's vertical speed, at most 0.4: ±3° walking, ±18° sprinting. The yak's horns and the emu's beak stay rigid. | Done. Sheet: `heads-sway.png`. |
| 6 | The hands as shapes | Not changed. At the close-ups' size a hand is 2–3 pixels across, and a shape is what reads. | By design at this size. |
| 7 | The arms swinging straight forward and back | The walk's arms hang out from the sides (13°). In the runs, the front hand crosses toward the middle as it drives up (up to 10° at the sprint). | Done. |
| 8 | No transitions between the gaits | `locomotion()` in bodyanim.js: a body whose speed changes moment to moment. | Done (below). |
| 9 | The new rig not in the sports | Not started. | **Next.** It changes how every sport's athletes look, so it waits for the owner's word on the gaits. |

### Going between the gaits (`locomotion`)
- **Two families.** On the feet: stood still and the walk (both feet share the ground). In the air: the jog, the run and the sprint.
- **Within a family,** the two gaits either side of the speed are mixed by where the speed falls between their paces. Each is sampled at the same moment of its stride (all put the right foot down at 0). The stride turns over at the step rate measured for that speed. Below the slowest gait or above the fastest, the stride is never longer than that gait's: past it, the steps quicken rather than the legs over-reaching.
- **Off each gait's own pace,** the legs' and arms' swing is scaled about its mean by the stride's length against the gait's own. A walk at 1.8 m/s reaches further, and a jog at 2.5 shorter, so each foot lands where the leg can carry the body over it.
- **Between the families,** the change is made at a footfall, as people make it: a walk breaks into a jog above 1.9 m/s and drops back below 1.7. From that step the new family's legs take over, and the whole body is eased across over 0.4 s.
- **The feet.** Each foot is put down where it lands and held there until it lifts. Which feet are down comes from the mix's share of the stride on the ground; stood all but still, both are down.
- **Leaning.** Speeding up, the body leans into it; slowing down, it sits back (3° per m/s², at most 10° forward and 8° back). The head is held level against the lean.

Measured over a run from standing to a sprint and back to standing (17.5 s at 60, `transitions.mp4`; BR-9):

| Measure | Result |
| --- | --- |
| Planted foot | within 7 mm of its footprint |
| Under the ground | nothing |
| Joints | every one in range |
| Hips' path | sharpest 74 m/s² |
| Worst snap | 141k °/s² (a knee as the run slows into a jog) |

The largest slips (5–7 mm) are the first steps out of the stand and the jog at 2.9 m/s just after the change of family.

### All notes closed (4 December 2026)
- **#1 The knee at toe-off: done.** Two changes:
  - From mid-stance to toe-off, the stance knee follows its own curve, and the heel's rise is solved each frame to keep the foot on its footprint. The heel's rise is what lets a leg straighten as the body passes over the foot, so the knee bends once and straightens once at the key's pace, instead of holding bent and snapping straight in the last 20 ms. The heel's rise stays within the ankle's range.
  - The planted toes follow the foot's roll throughout the stance (flat to the ground, up to the 55° a pushing toe bends), and leave the ground at the speed they were bending.

  Worst snap per gait, after against the straight mix:

  | Gait | Before | After |
  | --- | --- | --- |
  | Walk | 52k | 47k |
  | Jog | 72k | 38k |
  | Run | 88k | 80k |
  | Sprint | 102k | 89k |

  The sprint knee's own snap measured at 240 fps went from 376k to 158k °/s².
- **#6 The hands: done.** Each shape now sets every finger's bend at the knuckle and the middle joint, how far they fan, and the thumb. Close up (5 px a unit and more) four fingers are drawn, and the palm is flat. Smaller, the fingers are drawn as two pairs. Side on, the shapes read apart: open is long and flat, spread is fanned, a fist is round with the thumb folded over it, a grip is a hook, and a point has one finger out (`hands-close.png`).
- **#9 The rig in the sports** is the next step, not a note.

## Into the games: Globall and Kickball (December 2026)
The sport rig now draws every player in Globall and Kickball, close up. Kickball shares Globall's runs and its drawing, so both moved together.

- **Runs.** Every run a scene makes (`runAlong`) is now the four gaits, mixed by the speed the play gives (`gaitRun`, `js/ui/sportbody.js`). Each foot is held on its spot of the picture's ground. A run is worked out once, at 120 fps, and kept: a scene asks for it again every frame.
- **Every other pose.** Each of the old 11-point poses is converted onto the rig (`fromOld`). The hips, the spine's bend and twist, and the head match the old figure. Each hand and ankle points the old way from its shoulder or hip, scaled by the arm's or leg's length. The knees and elbows bend the old way, and the feet are pitched as before. `RP_OLDRIG=1` draws the old figure for comparison.
- **Heads.** Each animal's 3D head (equal volume) replaces the side-on sprite, so the head turns with the body at every angle.

### What judging it on the broadcast found, and fixed
- **Kit.** The old figure took its shorts' length and the sock line from the sport's build (Kickball: long, loose shorts to the knee, socks from just under it). The new one now does too (`look.shortsAt`, `look.sockAt`, `look.baggy`).
- **Arms lost in the shirt.** A hanging arm lies too close to the side of the trunk for the drawer's shadow line between parts (0.75 units of depth), so a sleeve the shirt's colour vanished at TV size. An arm across the trunk or a thigh now always draws that line (`draw3.hard`).
- **Crouched poses.** The rig's legs are longer than the old figure's (Kickball 3.6%, Packing 13%). Pinned to the old ankles, every converted pose bent its knees about 30°. Each ankle is now scaled by the leg-length ratio, as the hands already were.
- **The walk.** Kickball's players walk at about 0.8 m/s. There the walk crept on bent knees, landing at 35°. Three causes:
  - **The heel strike's step was short.** It was 0.56 m against the walk's 0.63 m, and the cycle took up the rest by bending the landing knee. Its thighs moved from 18° and −12° to 21° and −15°, both inside the clinical ranges (18–30 and −22 to −8). The step is now 0.63 m.
  - **The hips went lower than the keys.** The walk's rise and fall was a cosine set 0.1 units under mid-stance. It now runs through each key's own hip height at its place in the stride. The hips rise and fall 2.0 cm, inside the 2–6 cm reference.
  - **The trailing heel stayed down.** From mid-stance on, a straight trailing leg came up short of its footprint, and the hips dropped instead. Now the heel rises onto the ball just far enough for the leg to reach (`rollUp`), as a walker's does through terminal stance.

  Below its pace, a walk's hips also ride flatter, since the drop goes with the square of the step (an inverted pendulum). That rule follows the stride over about an eighth of a second, so the first step out of a stand stays smooth.

  Landing knee at each speed:

  | Speed (m/s) | 0.5 | 0.78 | 1.0 | 1.3 | 1.6 |
  | --- | --- | --- | --- | --- | --- |
  | Before | – | 35° | – | 33° (the cycle) | – |
  | New keys only | 24° | 30° | 27° | 10–14° | – |
  | After | 9° | 16° | 18° | 10–14° | 9–14° |

  At pace, heel strike now lands at knee 8° and hip 30° (references: 0–8°, about 30°).

### Still to do in the games
- Runs ignore a player's manner (`styled`), their eyes on the ball, and the pose a run sets off from (`from`). These apply to converted poses only.
- Runs chained from `gait(v)` keys still go through the converter, not the rig's gaits.
- The wide match cameras (`fieldcam.js`) still draw the old figure.
- Gridiron, DribbleHoops and Packing are next, in that order. Each gets the same broadcast review.

## One sport at a time: Kickball (December 2026)
The owner's direction (7 December 2026): finish one sport fully, learn everything it needs, then take those findings and the process to the next. Kickball goes first; its roll, kick and catching are the critical, nuanced moves. Each step is pushed to main.

### Step 1: closing the gaps from going into the games
- **The broadcast was drawing the converter, not the rig.** Globall's `actor` always passed its old skeleton to the drawer, and `drawSport` only used a run's own rig pose when no skeleton was given. Every run on the broadcast went through the converter. Now a rig pose always draws as itself.
- **Blends now happen on the rig.** Going from a run into a move used to swap the run's rig pose for a converted 2D one at the first frame of the blend: a jump of 5–8 px at close-up size, mostly knees and hands. The shared 2D `mix` now keeps both poses and the share whenever either is on the rig (`pose.pair`), and the drawer mixes the bodies joint by joint. A foot the run has down stays on its print, then steps, lifted, into the move's place over the last 40% of the blend.
- **Manner and eyes on runs.** A player's carriage and reach (VA-3) and their eyes on the ball (VA-6) used to be dropped from rig runs. They now go onto the rig: carriage tips the chest and neck, reach lengthens the arms, the head nods toward the target, and a hand can be put on a point.
- **Runs keyed by speed** (`gait(v)` keys) now run on the rig's gaits too.
- **The wide cameras.** Kickball's 3D field camera draws its players, coaches, umpires and the people at the edges on the rig (`stood(…, { rig: true })`). It's opt-in, so Gridiron, DribbleHoops and Beast Racing keep the old figure until their turn. Globall's wide cameras are left for its own pass.
- **The converter's elbows and knees no longer flip.** As an old arm or leg straightened, the direction to bend the new one became noise. The old bend now leads, with a small natural default (elbows back and down, knees forward) under it.

### Speed: a run cost a second to start
Measured: the first frame of a run took 1.2–2.6 s to solve (a 4-second run at 120 fps, all at once), and a full Kickball test run took 15–30 minutes against 1 with the old figure. On the live TV that would be a freeze at every cut to a runner. Now:
- **The gait cycles are baked:** each is laid out once in a table, 120 poses a stride, and read back between them. Before this, every frame re-solved two or three cycles' planted legs.
- **Runs are solved lazily**, only as far as the moment asked for, carrying on from there.
- **The roll-up** (a walking heel coming up behind) is found by halving in a tight bracket, and only once a frame.
- **A planted foot's hold** stops as soon as it is on its print and pitched, to a tolerance tight enough that the motion is unchanged.

| | Before | After |
| --- | --- | --- |
| A new run's first frame | 1,200–2,600 ms | 20–30 ms |
| A run, per TV frame | – | 2–3 ms (a walk 4–8 ms) |
| Kickball's slowest scene, per frame | – | 18 ms (a 24 fps frame allows 41) |
| Kickball, Globall and highlights tests | 30+ min | 8.5 min |

Building and baking the gaits cost about 0.8 s, once per body per session, at the first runner. That is now done ahead, in the TV's spare time (step 9).

### Faults found in the motion on the way
- **The first step from a stand flickered.** Standing still, the stride clock kept ticking, so one foot lifted and dropped again within 40 ms of setting off. The stride now waits until the body moves.
- **A foot was put down where it wasn't drawn.** A foot that had just lifted is eased from where its leg was, but a landing was placed from the uneased gait pose, so the print could land 0.8 units from the drawn foot. The ease now comes first.
- **Hips jumped when a foot left.** Where a straight leg had needed the hips down to reach its print, the drop vanished in one frame when that foot lifted. A drop no longer needed now eases off at 3 units (0.23 m) a second.
- **The change from walk to jog dropped the hips a unit.** The trailing foot stopped rolling up onto its ball at the change of family. A foot put down walking now keeps rolling up through the change.
- **The roll-up overshot.** A secant search found a heel rise where the leg reached, but not the least one, so the heel rose 9° too far and the knee bent 34°. It's back to halving, in a close bracket.
- **A slip in my own code, and the same one in FastCar.** A `//` comment written mid-line silently swallowed the statement after it. The syntax check now also catches an assignment with a call in it after a `;` or `)` inside a comment. It found the same slip in FastCar (`fastcar.js:222`): a car sliding after a wreck never had its lane updated. Fixed; FastCar's tests pass.

### Tools
- `node tools/beat-review.mjs <sport> <scene/kind> <out.png> [n] [fps] [crop] [zoom] [from,to] [seed] [new|old]`: one beat as broadcast, frame by frame, old against new. `CAMS=1` uses the replays' 3D cameras; `COLS` sets frames per row.

### Step 2: the roll
The old roller stood still on the strip, knelt and let go; from the camera behind them nothing showed the approach, the swing or the stride. The roll is now one move on the rig (`js/ui/kbmoves.js`), built with a new tool for moves (`js/ui/moves.js`).

**The move tool.** A move is:
- **key poses**, each angle on an eased curve through its keys that never overshoots one;
- **footprints**, each foot held on its print or carried between prints on a low arc;
- **a path for the hips.**

The legs reach to their feet every frame. The hip height is planned ahead: how far the hips must come down for the legs to reach (planted feet, and a stride reaching out for its print) is worked out a 120th of a second apart, widened and eased, so the body goes down into a stride before it lands. It never drops in a frame. A planted foot's pitch is held no steeper than its toes can bend flat (about 50°). The kick and the catches will be built with this tool too.

**References.**
- **Ten-pin bowling** (Sensors 2023, PMC10575452: elite bowlers, IMU motion capture): the top of the backswing about shoulder height (1.69 ± 0.22 m on 1.88 m bowlers), 640 ± 95 ms from the slide foot's touch to release, the body carried at 2.6 m/s.
- **Lawn bowls** (Bowls WA coaching study, six elite bowlers): the front knee bent about 90° at release, the back knee about 80°, the trunk 22° forward, the upper arm 53° behind at the front foot's touch.
- **The underhand roll** (Human Kinetics' critical elements): step with the foot opposite the arm, keep the arm straight, let go below the waist, follow through at the target palm up.
- **Kickball pitching:** start 1–2 m behind the rubber, let go off the fingertips at hip height or lower, a low-to-high arc.
- **The game's own ball speeds:** 12.8 m to the plate in 1.5, 1.15 and 0.86 s at the three paces.

**The move.**
- **The approach:** steps of about 0.3 s, as many as the scene's time allows (two for a fast roll, three for a slow one), each foot lifted a moment after the other lands. The last is the long stride onto the front foot (the one opposite the rolling hand), 0.72–0.92 m. It lands 0.24 s before the release on a soft roll and 0.14 s on a hard one.
- **The arm:** the ball held in both hands at the set, pushed out on the first step, let fall past the hip, and taken back to the top of the swing as the last step lands (42–64° behind, by pace), the shoulders opening to it and the other arm out for balance.
- **The release:** deep on the front knee (90–95° written; the hips set 6–10 cm into the lunge so the planted legs bend into it), the back knee down toward the ground on its toes, the trunk 40–44° forward with the head up at the plate. The rolling arm hangs just ahead of straight down; the hand is on the spot the ball sets off from.
- **The deliveries:**
  - **The roll:** let go a hand off the ground, on through with the arm up at the plate.
  - **The spin:** side-arm with the wrist turned over it, the arm across the body after it and the back leg kicked out.
  - **The bounce:** let go higher, under the hip, flicked up, with the old hop after it.
- **After:** the back foot comes up behind and through to beside the front one.
- **Left-handed** rollers (their foot) get the same move mirrored.

**On the broadcast.** The roll camera now looks down the strip at 14°, so the roller walks up into place from the foot of the picture. The ball is drawn in the hands until it is let go.

**Its checks** (`tests/moves.mjs`), for every delivery at every pace, by either hand:
- the planted feet held on their prints (under 0.1 units; measured under 0.06);
- nothing under the ground;
- every joint in its range;
- the trunk and head no faster than 6 m/s, a swinging foot no faster than 16, and the rolling hand no faster than 1.3× its ball's average speed;
- the roll let go a hand off the ground (the knuckles under 0.3 m), the spin and the bounce under the hip;
- the follow-through up past the shoulder at the target (the spin's across the body);
- 0.9–3.5 m up the strip to the release.

The checks failed the first versions:
- The release was at the knee, because the arm's angle was set against the leaning trunk, not the world.
- The swings ran at 20 m/s: four steps had been squeezed into 0.72 s.
- The hips dropped a unit in a frame as the stride landed.
- A slow roll swung its arm as fast as a hard one.

### Step 3: the kick
The kick is seen from the roll camera, from in front, the kicker about 30 px tall, kicking out at us. Kicked square to the camera, the leg swings straight at the lens and the follow-through hides in front of the body. A real kick comes in at an angle, which is what makes it read from here. The kick is now one move on the rig (`kickMove` in `js/ui/kbmoves.js`).

**References.**
- **The soccer instep kick** (Kellis & Katis 2007, PMC3786235):
  - the support foot 5–10 cm behind and 5–28 cm beside the ball (Hay);
  - the hip extended up to 29° in the backswing, the knee folding;
  - through to contact with the hip flexed about 20° and the ankle pointed about 12°;
  - the knee straightening at 1,100–1,900°/s;
  - an approach under 45° to the target.
- **Youth players** (PMC4234773): the foot at 13.6 ± 1.7 m/s at contact.
- **Kickball's own reference pass:** the thigh through first and the shin trailing (the knee leads); a kick in the air's big follow-through near chest height with a hop off the plant foot; a grounder's short and low, the body over the ball, stopping about hip height; a bunt only a push of the foot.

**The move.**
- **The approach:** from behind and to the support side, 35° off the line to the target, the body facing along its run. A step in with the kicking foot, then the support foot planted beside the ball: its heel 14 cm behind the ball's middle and 22 cm to the side.
- **The backswing and contact:** the kicking leg drawn back as the plant lands (hip 24° extended, the heel up behind), cocked with the thigh through and the shin trailing (knee 112°), then all but straight through the ball. At contact the ankle is pointed and the foot's top is behind the ball's middle, at whatever height the roll brings it (on a bounce too). The hips turn through to the target from the run's angle.
- **The follow-through, by kind:**
  - **Air** (fly, pop, a whiff): up past the hips toward chest height, leant back, with the hop off the plant foot.
  - **Line** (liner, slice): about hip height.
  - **Low** (grounder, dribbler): over the ball, a little under the hips.
  - **Push** (a bunt): a push, low.
  - All carry the leg across the body, the hips turning on past the target.
- **After:** down onto the kicking foot ahead, the first step for first.
- **Mirrored:** a left-footed kicker (their foot) gets the same move mirrored. Each kick has its own pace (0.88–1.12), seeded from the play so the roll camera and the call after it agree.
- **On the broadcast:**
  - The kicker is drawn so the kicking ankle is on the ball where the ball is at contact.
  - They stay square to the camera, turned on the rig itself, and turn for first with their facing eased from the kick into the run. The old figure snapped from facing us to side-on in one frame.
  - A foul or a miss carries the same move on into the call.

**New in the move tool:**
- **Free swings:** between a lift and the next landing, a leg can go as the keys have it (a kick's swing), eased in from where it left the ground over 0.08 s and out onto its landing over 0.1 s.
- **The hips' path** can run across the ground as well as forward.
- **A foot in the air is carried by its heel.** It had been carried by whichever of heel or ball was lower, and as its pitch crossed level mid-step the pivot flipped and the foot jumped (21–22 m/s spikes in a 0.2 s step).

**Its checks** (`tests/moves.mjs`), for every kind, by either foot, met low and met on a bounce:
- the planted feet held, nothing under the ground, every joint in its range;
- the trunk and head no faster than 6 m/s, the kicking foot no faster than 22;
- the foot's top on the ball at contact (within 6 cm; measured 0);
- the support foot planted beside the ball (5–20 cm behind, 10–30 cm aside);
- the follow-through's height by kind.

They failed the first versions: the follow-throughs of liners and kept-down kicks ended 0.26 and 0.52 m under the hips, and the step's foot spiked as above. The kicking foot now peaks at 13.6 m/s at contact.

### Step 4: the catches, first the fly caught on the run
The old fly catch ran in, put the hands up to the ball, and then dropped it to a "hold" with the ball at the side of the thigh. On the rig that read even worse, since the converted pose held the ball low and out to the side.

**New in the move tool: layers.** An action's upper body (arms, shoulders, chest, neck and head) goes through its own eased keys over a run's legs, by how far the action has taken over (`layer` in `js/ui/moves.js`). The run's feet stay its own, held on the ground. Catches on the run use it, and tags and throws on the run will.

**The catch on the run** (`catchUpper` in `js/ui/kbmoves.js`). The fielder runs it down and pulls up under it with the gaits. The arms do the catching:
- **Up into the ball's way** 0.45–0.15 s before it comes, both hands, the arms drawn in so the hands are together: over the forehead for one dropping from high (a pop or a fly), at the chest for one coming in flatter (a slice), a basket at the belly for one sinking low or hit hard (a liner).
- **The give:** the hands go back with the ball as it arrives.
- **Pulled in** to the chest, the body curled over it.
- **Held** there, the head up to the infield.

The scene already draws the ball between the hands, so the ball follows the rig's hands.

**Its checks** (`tests/moves.mjs`, MV-11): for a catch overhead, at the chest and at the belly, the hands are together where it is taken as the ball arrives, it is pulled in to the chest after (within 0.4 m), and the run's feet are untouched. The first version failed them: the hands came up 0.67 m apart overhead and 0.45 m at the chest, the arms reaching up parallel rather than in to the ball.

**The roller taking the ball back** (`close/getball`, about 15 a match) had the same fault: caught at the chest, then dropped to a hold at the thigh. It now uses the same catch, laid over a body stood still (the gaits' own stand) at the throw's height, and the ball is kept at the chest.


### Step 5: the plays at a base
The slides, the runner knocked flat and the stretch at first were 2D stick poses converted to the rig. On the rig they read wrongly: the hook slide stood on its folded foot, the runner knocked down lay with the arms in the air, and the first baseman's "stretch" was the same standing reach as the tagger's.

**Written on the rig** (`GROUND` and `groundPose` in `js/ui/kbmoves.js`), and attached to the old poses as `.rig` in `js/ui/channels/kickball.js`, so the sport rig draws them as written and the old figure keeps its sticks:
- **The hook slide:** sat down on the backside, the hips about 0.16 m up. The lead leg goes out straight along the dirt to the bag, heel down. The folded leg's foot goes under the lead knee, the knee out to the side and the foot flat. The legs are placed by IK, not written as angles; as angles, the folded shin hung down and propped the hips 0.35–0.4 m up. The first IK placement turned the hip out 67°, past its 45°, so the knee's pole was moved up and out.
- **The head-first slide:** laid out flat, the hips on the dirt, the arms out past the head, the head up to look at the bag.
- **Flat on the back:** the runner knocked down at the plate, on their back with the knees up.
- **The stretch at first:** a deep lunge to the throw. The glove-side knee is bent about 78° and the front foot flat, the hips lowered until it is. The back leg reaches to the ground behind, and the hands go out past the knee. It is now its own pose (`P.stretch`), used only at first. The tagger's set (`P.reach`) stays standing, and the tag itself stays the converted pose, which reads well on the rig.

`sportbody.js`'s `rigOf` now sites a rig pose by its own lowest point, so a pose written lying down lands on the ground.

**Its checks** (`tests/moves.mjs`, MV-12):
- Every ground pose is in range and set on the ground: nothing under it, nothing floating.
- The hook's hips are under 0.2 m and its lead heel is on the dirt with the knee nearly straight.
- The head-first slide is low, with the hands ahead of the head.
- Flat really is flat.
- The stretch has both feet down, the lunge knee past 60° and the hands past the knee.

The first version failed three of them: the hook's folded toes were 0.10 m under the dirt, which was fixed by bringing the foot up flat; the stretch's front heel was 0.18 m off the ground; and the head-first's head-height limit was too strict for a head that is up and looking.

**Judged on the broadcast** (`tools/beat-review.mjs kickball close/base`, plays 2, 8, 14 and 15): the hook slide into second reads as a slide. The runners knocked flat at the plate lie on their backs.

### Step 6: the throws
A throw on the field was one held stick pose ("flip", "toss" or "heave", picked by its length) for half a second either side of the release. The body didn't move; it just stood in its pose.

**The throw as a move** (`throwMove` in `js/ui/kbmoves.js`), from the overhand throw's phases (Fleisig, Escamilla) and slowed for a 10" rubber ball. For the right hand, mirrored for the left:
- **The gather:** set square, the ball in both hands at the chest.
- **Side-on:** the hips turn about 70° away from the target, the front foot lifts, and the throwing arm swings down and back past the hip. The glove arm points out at the target.
- **The front foot lands** a stride on: 0.4 m for a flip, 0.8 m for a heave. The hips open while the shoulders stay closed (the trunk twisted 30° against them). The throwing hand is up behind the head: the elbow at shoulder height, the forearm laid back.
- **The release:** square to the target, the hand ahead of and above the throwing shoulder. The trunk is flexed 18–30° over the braced front knee and the back heel is up. The glove arm is pulled in to the chest.
- **On over:** the arm goes down across the body to the outside of the front knee. The back leg comes up and through to land beside the front foot.

The throw's length sets the stride, how far back and up the arm goes, how far over the body goes after it, and the time (0.75–1.1 of the heave's).

The hands are placed by IK against each pose's own shoulders, then held to the joints' ranges. Where IK turned an all-but-straight arm past its turn, clamping the turn is all that changes.

**In the game:**
- In the field cameras, each fielder's throw runs from 0.45 s before it is let go to 0.4 s after. It faces where the throw goes and is pinned where the play has the fielder at the release, so the move's own stride doesn't move them off their spot.
- A throw straight after taking the ball takes over from the taking as the arm swings back (0.3 s before the release), not half-way through its cocking.
- The old figure keeps its held poses.

**Its checks** (`tests/moves.mjs`, MV-13 and 14), for a flip, a throw across the infield and a heave, by either hand:
- The planted feet are held and every joint is in range.
- The throwing hand goes no faster than 20 m/s.
- At the front foot's landing, the hand is up behind the throwing shoulder and the glove hand is 0.3 m or more out toward the target.
- At the release, the hand is ahead of and above the throwing shoulder.
- After it, the hand is below the hips on the glove side.

What the first version failed:
- The arm's swing back was solved with the elbow bent 94° and the arm turned 147° in (the target was too close to the shoulder). It was moved out to an all-but-straight arm.
- The glove arm's point at the target, with the body side-on, read as the arm reaching 68° behind the back. It was aimed a little forward of side-on.
- The hand reached 20.5 m/s; the cocking was moved 0.02 s earlier.
- The body leaned back as if falling through the gather, because the hips were behind both feet. They were moved over the back foot.

**Still open** (closed in step 10):
- A planted foot couldn't turn in the move tool. The back foot stayed pointed along its print while the hips turned side-on over it, and its toes dipped up to 6 mm as the body turned.

### Step 7: the catcher behind the plate
The catcher is seen in every roll's close-up, small, behind the plate and facing us. Their squat and the scoop down on a ball were stick poses drawn square to us. Converted to the rig they read as a body bent over sideways: a figure leaning toward the camera can't be told from one leaning to the side in eleven points. The throw back to the roller was two held poses (wind, toss).

**Written on the rig** (`catcherPose` in `js/ui/kbmoves.js`), from baseball's receiving stance, which kickball's catcher copies, lower and two-handed:
- **The crouch:** the feet a little wider than the shoulders and turned out, the hips down to about knee height (0.42 m) with the thighs near level, the trunk up and a little forward, both hands out ahead of the knees.
- **The scoop**, down on a ball rolling in: the knees out, the trunk over, both hands on the dirt ahead of the feet.

The legs are placed: the ankles go where the feet stand, the knees go out over the toes, and each foot is turned flat. As written, the toes dipped 4 cm into the dirt.

**The throws:**
- **Back to the roller** after a take or a miss: the throw move (`throwMove`, a short one) up off the ball, released when the old toss was.
- **Down on a steal:** a longer throw up out of the crouch. It goes over the roller's head to second, or turned to our right for third.
- Both are pinned where the catcher stands at the release. The ball is held in the throwing hand once the hands part, so it follows the arm down and back, up behind the head and out.

The old figure keeps its sticks.

**Its checks** (`tests/moves.mjs`, MV-15):
- Both poses are in range with both feet flat.
- The crouch's hips are 0.35–0.5 m up, with the hands out ahead of the knees at their height.
- The scoop's hands are on the dirt ahead of the feet.

**Judged on the broadcast:**
- `roll/call` 1: a take, scooped and thrown back.
- `roll/roll` 69: a steal of third, the catcher up and throwing across to our right.

### Step 8: the diving catch
The outfielder's dive out of the sprint went through the shared stick poses (launch, flight, down on the chest). On the rig, a body lying out flat converted from eleven points can't be told which way up it is: the same fault as the slides.

**Written on the rig** (`divePose` in `js/ui/kbmoves.js`), from an outfielder's layout dive side on:
- **The launch:** up on the push foot's toes behind the hips (placed by IK, the hips 0.8 m up), the other knee driven up, the trunk tipped well forward, both arms reaching out ahead.
- **Laid out:** level in the air, the arms out past the head with the hands together, the legs straight back and the toes pointed. The scene lifts it off the grass as before.
- **Down on the chest:** on the chest and forearms, the head up and the ball held up off the grass in both hands, the knees bent with the feet up off it.

The get-up after is unchanged. The shared dive poses stay as they are for Globall and the old figure; Kickball's copies carry the rig poses.

**Its checks** (`tests/moves.mjs`, MV-16):
- In range.
- The launch is on the push foot's toes, the other foot 0.15 m or more off the ground, the hands out ahead.
- Laid out: the trunk within 20° of level and the hands together past the head.
- Down: the chest under 0.3 m and the ball held up over 0.2 m in both hands.

The first launch sat on its folded lead knee (set down on its lowest point); it is now stood on the push foot by IK.

Judged on the broadcast: `close/catch` 1 of seed 103 (seed 101 has no dive).

### Step 9: the gaits made ahead
A sport's four gaits are made once per body: their cycles built (the walk's alone solves 34 poses) and their tables laid out, 120 poses a stride. All at once at the first runner, that was about 0.8 s, a freeze on air.

Now (`js/ui/spare.js`, `warmGaits` in `js/ui/gaits.js`):
- **The work is split.** The cycle's making (`cycleSteps` in `bodyanim.js`) and the gaits' (`gaitSteps`) are generators that yield between the poses they solve. The tables are filled six rows at a time.
- **It runs in the TV's spare time.** The TV loop gives what is left of its 7 ms frame budget, after the pictures, to the waiting tasks (`runIdle`). Kickball's channel queues its body's gaits when it is made (`warmSport`).
- **Nothing depends on it.** Whatever isn't done yet is finished at once when it's asked for (`gaitSet`), as before.

Measured in 1 ms slices for Kickball's body:
- 221 slices, 660 ms of work in all.
- The longest slice is 37 ms (the first, with the code still warming up); the rest are 15 ms or under. One indivisible piece was 140 ms before the cycle's making was split.
- After it, `gaitSet` takes 0.02 ms.

**Its check** (`tests/moves.mjs`, MV-17): made a slice at a time, no slice over 60 ms, and the gaits are identical to those made at once.

### Kickball: where it stands (the final survey)
On the rig now, each judged on the broadcast and held by `tests/moves.mjs`:

| Move | How it's made | Check |
| --- | --- | --- |
| Every run, walk to sprint, with its starts and stops | the four gaits (`gaitRun`) | BR-8, BR-9, AR-6 |
| Blends between any two poses | mixed on the rig (`pose.pair`) | AR-5 |
| The roll, three deliveries, three paces, either hand | a move (`rollMove`) | MV-2 to MV-6 |
| The kick, four kinds, either foot, met low or on a bounce | a move (`kickMove`) | MV-7 to MV-10 |
| The fly caught on the run; the roller taking the ball back | a layer over the run (`catchUpper`) | MV-11 |
| The hook and head-first slides, knocked flat, the stretch at first | written poses (`groundPose`) | MV-12 |
| Every fielder's throw, a flip to a heave, either hand | a move (`throwMove`) | MV-13, MV-14 |
| The catcher's crouch and scoop; the throw back, the throw on a steal | written poses and the throw | MV-15 |
| The diving catch | written poses (`divePose`) | MV-16 |
| The gaits made ahead, in the TV's spare time | `warmGaits`, `spare.js` | MV-17 |

Still converted from the old sticks, and reading acceptably on the rig: the tag, fielding a grounder (`scoop`, `chestC`, `mitt`), the umpire's calls, the celebrations, the get-up after a dive, the fans and the people at the edges.

Still open:
- ~~A planted foot can't turn in the move tool.~~ Done in step 10.
- ~~Throws out of a run switch in a frame.~~ Done in step 10.
- ~~The wide overhead camera's figures.~~ Judged (step 10): it draws its own small sprites, about 8 px tall, not the rig, and old and new are identical. At that size the sprites read better than any body would, so they stay, as the far cameras' small figures do.

### The playbook, for the next sport (Gridiron)
What Kickball taught, as the order of work.

1. **Make the review tool work for that sport first.** `tools/beat-review.mjs <sport> <scene/kind>` draws a beat as broadcast, old against new. List the beats by scene and kind (a short script over `showOf(leagueRec(sport, seed))`), and find the seeds and beat numbers where each move happens. Some moves happen once a match or not at all: look across seeds (the dive was only in seed 103).
2. **Survey before building.** Render every kind of beat old against new, cropped and enlarged on the athletes. Write down what reads wrong on the rig, not just what's missing. Kickball's worst faults weren't missing moves:
   - converted poses that can't say which way up a body lying down is (every slide, the dive, knocked flat);
   - front-on crouches read as bent sideways (the catcher);
   - held poses where a move should be (the throw).
3. **Pick the moves by how often they're seen and how wrong they read.** For Kickball that was the roll (every pitch), the kick, the catches, then the base plays, throws, catcher and dive. For Gridiron, likely: the snap and the stance (`stance3`, `stance2`), the pass (`cock`, `release`, `follow`, and the pocket's shuffle), the run with the ball tucked and the stiff arm, the tackle (wrap, drive and the dive at the legs), the catch, the punt and the kick, the pile.
4. **For each move, references first.** Measured numbers from studies where they exist (angles, times, distances, speeds), coaching cues where they don't. Write them at the top of the move's code.
5. **Build it on the rig, by the right tool.**
   - A **move** (`move()` in `moves.js`) for anything with steps and timing: keys, footprints and the hips' path. The legs are placed and the hips planned for you.
   - A **layer** (`layer()`) for an upper-body action over a run.
   - A **written pose** for a held position, with the legs (and the arms, where they must reach a point) **placed by IK, not written as angles**. Angles for a body on the ground came out wrong every time: the folded leg propping the hook slide up, the scoop's hands, the launch on its knee.
   - Hold IK results to the joints' ranges (`held()`); where IK turns a near-straight arm past its turn, clamping the turn is all that changes.
   - Attach a written pose to the old one as `.rig`, so the old figure keeps its sticks and blends happen on the rig.
6. **Draw a sheet before the broadcast.** Each pose or move from the side, three-quarter and front, at a size where you can see the joints. Most faults show here, faster than on the broadcast.
7. **Write the checks, then let them fail you.** Per move: planted feet held, nothing under the ground, every joint in range, speeds a body can make (trunk and head ≤ 6 m/s; the limb's own limit from references), and the move's own landmarks (where the hand is at the release, where the foot is at contact, what touches the ground). Every move here failed its first checks at least once, on something the eye had passed.
8. **Then judge it on the broadcast,** old against new, at the beats you found in step 1. Fix where the scene puts the body (pinned at a moment that matters: the release, the contact) and what it carries (the ball in the right hand).
9. **Run the whole chain before each push:** syntax, dupes, body, anim-run, animation, moves, the sport's own tests, the reels and their test. Push each step to main, and mirror the doc to the project.
10. **Watch the cost.** Time the slowest scene per frame (under 41 ms at 24 fps, aim for under 20). Anything made once (a cycle, a table) is made ahead in the TV's spare time (`idleTask`).

Gridiron-specific notes, from a first look:
- Its players are drawn only through its 3D cameras (`stood` in `paint`), not as 2D close-ups. Turning on `rig: true` there is the first step, as Kickball's field camera did.
- Its runs are the old `runPoseM` by the ground covered, not the rig's gaits. They want `gaitRun`'s equivalent for a figure placed in 3D every frame (the runs are on the field's own path, not one scene's x).
- Two bodies in contact (the tackle, the pile, the line) are its centre. Kickball had only the tag and the collision at the plate. The pair pose (AN-30) on the rig is new work.

### Step 10: feet that turn, and throws out of a run
**A planted foot can turn** (`moves.js`). A footprint can now say which way the foot points (`yaw`, degrees, + to the left as the body's), fixed or keyed over time for a foot that turns while it's down. A foot that turns pivots on its ball: the ball stays where it was put and the heel swings round it. Feet in the air turn from one print's heading to the next's.

To hold a foot turned on the ground, `holdFoot` (`bodyanim.js`) takes the way it points:
- the knee is aimed that way, so the foot follows it;
- the ball is found along it from the heel.

The foot's pitch (`pitchOf`) is now measured along the foot's own heading, not along x. A foot turned across the body read as steeply pitched before. The gaits' feet point along x, so they are unchanged (all the gait tests pass as before).

**The throw's feet** now turn with the hips:
- the back foot turns side-on (65°) under the hips in the gather, pivoting on its ball, then round on its ball toward the target (25° off) as the hips open into the release;
- the front foot turns 45° with the hips before it lifts for the stride, and lands 20° closed.

Before, the back foot stayed pointing ahead while the hips turned 70° over it. Its toes dipped up to 6 mm into the dirt, which MV-13 had been allowing. Now the deepest dip is 0, and the throw's check is back to the kick's 4 mm. The planted-foot check now measures across the ground as well as along it (a turned foot's ball is off to the side). The first try failed it twice: the front hip turned 69° out (past 45°) because the front foot didn't turn with the hips before lifting; and an x-only slip check missed a sideways slip.

**Throws out of a run, or out of taking the ball** (field cameras). The throw used to replace whatever the fielder was doing in one frame. Now:
- it is mixed over the pose they were in over its first 0.15 s, and back out into the pose after over its last 0.15 s (on the rig, joint by joint);
- the way they face turns with it, from the way they were running (or toward the ball) round to where the throw goes;
- a fielder who wasn't busy starts the throw's gather 0.45 s before the release; one taking the ball goes into it 0.3 s before, as before.

Found by the chain on the way: a move's turned feet are marked on its pose (`dirs`), and mixing a move's pose with another one tried to mix that mark as if it were a joint, so a catcher's throw blending into its stand threw an error. It is now set aside with the other marks before a mix (`sportbody.js`). sportbody's own copy of the foot's pitch is now bodyanim's.

### Kickball: the dinger, directed (December 2026)
The owner's notes: one shot of a defender watching it go out, every time; nobody ever at the wall trying to catch it; it always looked like right field; and the replay camera locked on the wall for the whole trot. "Follow the action" shouldn't mean a ball that has already left the park.

What it was:
- After the wall close-up, the broadcast held the high camera for about 16 s while the runners trotted. That camera follows the ball, and a ball that's gone sits at the fence, so the shot was the wall.
- The wall close-up was one composition: the fielder running left to right and stopping. Left, centre and right fields only changed the uniform.
- The replay was one camera, low behind the plate, aimed at the fence.

**The shot list** (`dingerCuts` in `js/sport/kickball.js`): once the ball is gone, the story is the trot, cut as a director would:
1. **The flight**, high behind home (a low line drive skips this and goes straight from the kick to the wall).
2. **The wall** (`close/fence`), by how far over it went:
   - just over: the outfielder sprints, plants, and leaps with the glove over the top of the wall, the ball over the glove by a hand;
   - further: back to the wall with a hand on it, watching it go over the top;
   - way out: pulled up short on the track, watching it go.

   Then their own reaction (slumped over the knees, hands on the head, hands on the hips). The shot is mirrored to the side of the field it went to, and centre field goes either way. **A robbed dinger** (`p.robbed`) is now shown here as the leap with the ball in the glove over the top, coming down with it held up.
3. **The field, following the runners** (`follow: 'runners'`): the high camera framed on the kicker's trot, not on the ball.
4. **The kicker close up rounding a base** (`close/trot`), the camera running with them, with a celebration over the trot (`trotUpper` in `kbmoves.js`, laid over the run so the legs keep trotting): a finger at the sky, a fist pumped, a clap, the base coach's hand slapped at third, or nothing at all, head down.
5. **A reaction:** the roller on the strip (`close/roller`) turning to watch it go, hands on the head, bent over the knees, or a look up at the scoreboard (never held still); or the kicking side's fans (`close/fans`).
6. The field again, following.
7. **Home** (`close/home`), as before.

The order, the base, the reactions and their kinds all come from the play's seed, so no two dingers are cut the same. Every shot holds two seconds at least. Across eight dingers the field holds between close-ups are 2–6.5 s (one was 16 s).

**The replay** for a dinger: one of three angles by the play:
- behind the plate, up over the catcher;
- from the front row just over the wall, the ball and the outfielder coming at us;
- down the line, the flight across the picture.

Once the ball is over, the camera eases down onto the outfielder at the wall, not onto the seats. The replay is 0.4 s longer, to see the aftermath.

**New poses on the rig** (`reactPose` in `kbmoves.js`): hands on the hips, hands on the head, bent over the knees, the leap with the glove up, landed against the wall reaching up it, a finger at the sky, watching. The hands are placed by IK against each pose's own body. Hands-on-head first solved with the shoulders bent past their range and the arms out in front; the elbows were aimed up and out.

Still open:
- How often a dinger is robbed is the tuner's `rob` (about 0.1 a match). The leaps and near misses are now seen on every dinger just over the wall; making real robberies more common is a balance change, so it wasn't made here.
- The wall close-up's wall is drawn edge-on and thin; a deeper, padded look would read better.

Found on the way: my own inline `//` comment in `tests/kickball.mjs` swallowed a count after it. The syntax check didn't look in `tests/` and didn't know an `if` or a `const` after a comment's `)` or `;` was code. It now does both. It found two more:
- `js/ui/dice3d.js:528`: the dice marks' texture cache was never read, so every mark was redrawn;
- `tests/bookmath.mjs:83`: a check's failure report was swallowed, and its `if` silently governed the next check's line instead.

Both are fixed.

### Kickball: replays and close-ups on the simulation (8 December)
The owner's direction: no canned replays. The players make a play for the ball from their PAST and the matchups, and the replays show that simulation, closer up. The base plays never showed the base.

What was canned, and what replaced it:
- **The simulation** is now on the matchup engine (docs/MATCHUPS.md "Kickball on the engine"). Every fielder's runs and acts are recorded on the play.
- **The cameras draw the record.** The live overhead, the replays' 3D cameras and the close-ups all put each fielder where the simulation had them, with their own first step and speed (`fielderAt`). The UI's invented routes (`tracks`) are kept only for plays from before the engine.
- **The close-ups are 3D cameras on the play** (`closeCam`), not the scripted side-on 2D shots. A camera is placed where a director would put one, low with a long lens:
  - **a base or the plate:** in front of the bag and off the base path, the runner coming at the lens, with the bag between them and us. It tries either side of the path or behind the bag and takes whichever has nobody standing in its line to the bag.
  - **the trot:** off the path at the bag they round, turning with the kicker.
  - **the wall:** in front of it and to the side, the outfielder going back into the shot.
  - **a catch:** from the infield side of where it was taken.

  The umpires, coaches and people at the edges stand clear of a close camera's lens. The ball is drawn at its size (a 10-inch ball) and is gone once it is over the fence.
- **The dinger's wall shot** is what the simulation had the outfielder do (up at the wall, back to it watching, or short of it), not a kind drawn from its distance.

Judged on the broadcast:
- base plays at second, head-first and feet-first, the bag in shot;
- a catch in front of the wall;
- a run across the plate;
- a dinger with the left fielder back at the wall watching it go over;
- the kicker rounding third.

Still 2D and not on the simulation: the roller's reaction and the fans, which aren't plays, and the next kicker walking up.

### Kickball: the fielders, and between the plays (8 December)
The owner's direction: the men at the bases stood there; nobody looked ready to play. Fielders get athletic positions and move out of them, and the ones not in a play aren't lifeless.

**The field's own states** (`js/ui/kbmoves.js`, FT-9), on the rig, written from infield and outfield coaching:
- **ready:** an infielder as the ball is kicked: feet a little wider than the shoulders, knees bent, hips back and down, the back flat and tipped forward, the head up, both hands out at the knees and open. An outfielder's is higher, hands in front of the thighs. The catcher stays in the crouch.
- **the split step:** down lower and wider as the foot meets the ball, and back up out of it; an outfielder's less deep.
- **out of the stance:** the first strides blend out of the ready over a quarter of a second, not from a stand.
- **watching:** in the play but not on the ball, set in the outfielder's ready, turned to it.
- **at a bag:** waiting for a throw, square to the thrower with both hands up at the chest as a target.
  - On a force, the stretch: a foot on the bag, a long lunge toward the throw.
  - On a tag, down low with the ball at the dirt where the slide comes in (the swipe), until the call.
  - After an out, up with the ball shown.
- **a ball over an infielder's head:** they leap from the stance, both arms up, as high as the ball needs and no higher than their own leap.
- **a ball going out:** the outfielder at the wall watches it over with the head back, then stands with hands on the hips.

Which state is the simulation's: the throw coming, the call it ends in, when each fielder sets off, the cut-off and the wall acts.

**Between the plays** (`idleAt`). Once a play is over, every fielder and every runner on a bag stands about as a ball player does. Each has their own order and pace of acts, from a seed, each eased into the next over half a second:
- weight shifting from foot to foot;
- a fist punched into the glove;
- dirt scraped with a cleat;
- bent over with the hands on the knees;
- a word with the nearest one (turned to them, eyes on them, a hand going);
- talking behind the glove, up over the mouth;
- hands on the hips.

A runner on a bag and the baseman there talk to each other. The overhead camera's small figures show the ready as the goalkeeper's set and the stretch as the lunge.

**The ball at its real height.** The cameras on the field draw a ball in the air at the heights the simulation had it: off the foot, up to its top from its hang time, and down to where it is caught. The overhead keeps its own, lower arc so a fly stays in its picture. A dinger now clears the wall in the replays instead of passing through it, and the 3D cameras tilt up with a high ball.
- **The fence camera for a dinger** stands back far enough for the height it crosses at. The outfielder is at the foot of the picture and the ball in its top half as it comes; once it's over, the camera comes down onto the wall.
- **A ball kicked back at the roller and caught** shows on the roll camera: the ball comes at them and up into their hands at its height (a leap for one over the head), and they hold it.

### Kickball: the ball in the hands (8 December)
The owner's notes: the ball should fit in the players' hands, never be seen through a player catching or throwing it, and be part of the player's drawing when held; and its size jumped from a baseball's to a kickball's.

- **Held, it is part of the body** (`o.prop` in `js/ui/body.js`, carried by `drawSport` and the close-ups' `drawAt`). A ball held is a sphere drawn in the same depth pass as the body: in front of one palm (a hand's fingers curl to its frame's +x) and down along the fingers, or between both hands, or in the nearer hand when they are too far apart to hold it together. The fingers curl over it where they are in front, and the body never shows through it.
- **Who holds it** (the 3D cameras): between the play's paths (caught, picked up, gathered for a throw, at the bag), the ball is with the fielder nearest it; once a throw's arm cocks, it is in the throwing hand. In the roll camera, the roller's hands and the catcher's; in the close-ups, the catch taken back by the roller, the tag and the stretch at the bag, the catcher holding on at the plate.
- **One size.** A 10-inch kickball everywhere: 5/12 ft in the field's cameras (the far cameras had drawn it nearly twice that), 1.53 body units in a hand, and in the 2D close-ups the same against their figures (5 px on a figure drawn 3.1 a unit; they had 3 and 4). The roll's ball is sized against the roller where it is let go and the kicker where it is met.
- **The new deliveries on the roll camera:** a backspin quick off the hand and braking on the dirt, a topspin skidding on, a knuckler wobbling late, a change out of the fast one's motion.

### Kickball: fielding by where it is, and down and up (8 December)
The owner's notes: catches at every body angle; players in athletic position; how a ball is fielded shown by the body (arms and shoulders close, steps to the side, a leap, a dive, a backpedal or a turn and run with the eyes up, set in front of it early); no positional popping between animations; a slider or a diver gets their feet under them to get up (the pop-up, the belly scramble, up through the knees with the thighs splayed), with weight.

**The catch at any angle** (`reachPose` in `js/ui/kbmoves.js`, FS-3). From infield and outfield coaching: the ball taken where it comes, out in front with the eyes on it.
- Close to the body only the arms and shoulders go to it.
- Further to a side, a step out to that side: the body down and over the stepping knee, the trunk leaning to it, the further the longer the step and the lower the hips. On the throwing hand's side it's a backhand: the hips and chest turned so the glove reaches across.
- Low, down in the legs with the glove at the dirt and the back flat. At the chest, the hands out in front. Above the head, both arms up; higher still is the leap.
- The glove hand leads, a hand's length short of the ball and never further than the arm reaches (straight out at it). The other joins it on a ball close enough to the middle to take with both.
- Short of it, the hips are carried on toward it over the planted feet (a lean, a deeper knee), up to a third of a metre, and the arm reached again. The elbow goes whichever way gets the hand there inside the body's ranges: down and back in front, out to the side for one up, across for one over the other shoulder.
- A foot that can't lie flat under a deep knee goes up on its toes.
- Checked (MV-19): for a ball anywhere in reach standing (ahead 0.2–0.8 m, from the dirt to 1.6 m up, a metre either side) the glove is within 0.4 m of it, in range, feet on the dirt.

On the field's cameras, a fielder taking a ball (a catch, a ground ball fielded, a throw taken at a bag) eases into the reach over the half second before it comes, toward where the ball is against them at each moment, and holds it as it is taken.

**Going back on a ball in the air** (FS-4): a short drift back (under 22 ft) is a backpedal, square to the plate with the eyes on it (the stride run backward at a jog's pace); further, the drop step and the run, the head turned back to the ball.

**The cut-off** waits square to the throw with both hands up as a target, takes it there, and with no throw on turns in to check the runners. A throw on from them comes out of the take, turned from the ball round to where it goes.

**Laid out** (a fielder's dive, on the ground or for a ball in the air). The body is carried through the air to the ball (the track's dive run, 0.4 s, slowing to the ground), not slid there afterwards. The launch off the push foot, the flight, down on the chest and held there a moment (`DIVE_DOWN`, 0.45 s), then up: the belly push to hands and knees, a foot through to the kneel, up off it. The throw comes out of the get-up. A ball caught laid out is shown once up.

**Down and up** (`UPS`, `upOld`, AN-12). From references (baseball coaching on the pop-up slide; a head-first slider or a diving fielder pushing up off both hands; a player on their back sitting up and rolling over a knee; off the belly with the thighs splayed wide, up on the knees and round on one). Each way up starts from the pose they were down in and ends standing. The hips stay over the same spot all the way, so there is no positional pop, and each step is set down where it lies (its own height), so one blends into the next with weight.

| Way up | From | Through | Seconds |
| --- | --- | --- | --- |
| the pop-up | the feet-first slide | straight up over the tucked leg, the lead foot on the bag | 0.5 |
| the belly scramble | a head-first slide | hands and knees, a foot through to the kneel, up | 0.95 |
| up through the knees | a head-first slide (some runners) | the thighs splayed wide on the dirt, up on the knees, round a quarter on one as the other foot comes through, up | 1.0 |
| off the back | flat off the catcher | sat up with the hands behind, over a knee to the kneel, up | 1.02 |
| off the chest | a fielder's dive | hands and knees, the kneel, up | 0.8 |

The hands and knees and the kneels are placed, not written: the hips at their height, the knee down on the dirt under them with the shin back along it, the front foot flat ahead, the hands under the shoulders.

In the simulation (`runnerAt`) a runner down in a slide stays down a moment (`SLIDE_HOLD`: 0.25 s feet first, 0.45 head first) and then gets up their way where they lie, facing the way they came in. They can't go on to the next base until they're up. An out or a run walks off only once up.

Checked:
- MV-18: each way up in range, ends standing, the hips under 0.3 m off their spot; the hands and knees, the kneel and the pop-up placed.
- AN-12: over 400 plays no runner goes from the dirt straight to standing, and none moves while getting up.

**Sheets:** the ways up from the side and from in front, the catches at every angle, the dives and the get-ups in replays (the field's 3D cameras).

### Kickball: the crowd at its seats (9 December)
The owner's note: in some camera angles the crowd was drawn at the wrong scale and stayed put. The stands were painted on the outfield wall's own surface (and on a flat face along each foul side), so a camera near the wall saw a wall of heads as big as the fielder's, all at the wall's distance.

Now (`parkBeyond` in `js/ui/channels/kickball.js`) the stands rise back from the wall: an 8 ft walkway behind its top, then rows 1.8 ft up and 3 ft back each, behind the outfield fence and along both foul sides. Each ray past the wall is followed until it meets them, so every face is as far off as its seat: they shrink up the stand, and a camera at the wall looks up at them. Where one pixel covers more than a seat (across: a seat's width at that distance; up the stand: as many rows as a low camera sees edge on), the stand is a speckle of seats fixed to the seats, coarser by powers of two, never a moiré of rows sampled a pixel apart.

The marks (`js/ui/marks.js`, from Grid Iron's channel): each Kickball side's mark by its code in the score box, and either side of its name on the card before a match.

### Kickball: the roll and the kick, again (9 December)
The owner's notes: the kick chops from the stance into the move, it is rigid (the turn is the model rotating, not the body twisting; no weight in the upper body, no weight transfer); the roller has idle frames with no animation in poses that are no use, rigid instead of ready, and the ball is not in their hands; the ball does not go smoothly off the foot; and there is a wait when the camera changes.

**What was wrong, found in the code:**
- **The kicker** stood in two of the old 2D poses (a bounce between "stand" and "ready2") and swapped into the rig's kick 0.6 s before contact. The roller swayed between the old "hold" (hands on hips) and "step1" (a wide stance) and swapped into the roll at the start of the approach.
- **The kick's poses** turned the hips with the approach (the root's yaw) but the trunk hardly at all: no counter-twist, no lean away, no arched back, and the arms held near the body.
- **The ball** was drawn in the roller's hands only from the approach. In the set the hands are in front of the body, where the camera behind them can't see them.
- **The kicked ball** started at its own size and on the ground, not where the roll left it (a bounce was met up off the dirt).
- **The wait at the cut** was a 300–490 ms stall in the last frames of the roll camera: the kicker's run for first was a gaits run whose clock started at the start of the beat, so its first frame worked out three seconds of standing still. The moves themselves cost 200–370 ms at their first frame (their hip-drop table was worked out for the whole move at once). The first wide shot of a match stalled half a second making every animal's head.

**What changed:**
- **The kicker is one move on the rig from the start of the beat** (`kickMove` in `kbmoves.js`), and a take is too (kind `take`). The move starts with the ready stance: knees and hips bent, the trunk over them, arms loose, eyes on the roller, the weight rocked from foot to foot every 0.6 s. It goes straight on into the step.
- **The kick's weight**, exaggerated:
  - **The plant:** loaded, the support knee 50° under the weight and the hips dropped.
  - **The tension arc at the cock:** the kicking hip pulled back while the shoulders turn 30–34° the other way against it; the trunk arched and leant 18–22° away over the support foot; the support-side arm flung out wide and high (abducted 88–92°), the other forward.
  - **Contact:** the hips whip round (the root turned on through), and the trunk and shoulders snap after them over the ball.
  - **The follow-through:** the arms swap, and the trunk curls over the leg (or back, for one in the air).
- **The roller is one move from the start of the beat** (`rollMove`). They wait ready on the strip, knees soft and the weight forward, rocking foot to foot every 0.7 s, with the ball in the rolling hand at the hip, where it shows from behind. It goes into both hands at the set as the approach starts, and into the rolling hand for the swing. It is drawn with them (the prop) every frame until it is let go. A new ball from the umpire is caught first, then the move.
- **The ball leaves the foot from where the roll brought it**, at its size and its height off the ground, and eases into its flight over the first frames.
- **No stall at the cut:**
  - A run that sets off partway through a beat has its own clock, started then (`onFootFrom`), for the run to first and the walk off after a strikeout.
  - A move's hip-drop table is worked out only around the moments asked for, each sample once (`moves.js`): a move is ready in 20–45 ms, then a few samples a frame.
  - Every animal's head is made in the TV's spare time (`warmSport`).
  - Measured across the cut: 34–55 ms a frame, against 250–490 ms before. Beat starts: 45–90 ms, against 300–500.

**Checks** (`tests/moves.mjs`, MV-18):
- The kicker in the stance and rocking (3 cm or more), into the step with nothing jumping.
- The tension arc at the cock: the chest turned 20° or more against the hips, leant 10° or more away from the kicking leg.
- A kick ready in its first frame (under 120 ms).
- The roller waiting and rocking, into the approach with the head under 6 m/s.

## Grid Iron: the catalog (December 2026)

Kickball's playbook (above, "The playbook, for the next sport") applied to Grid Iron, **every move, not only the common
ones**: worked through in order of how much of the screen each takes, starting with the most seen. The share is
measured, not guessed: every field beat of two games drawn once a second, each figure counted by how tall it is on the
picture (`DEBUG.keys`, js/ui/debugflags.js), so a man filling a close-up counts for more than a dot on the wide shot.

Grid Iron's players are on the sport rig from this pass (`rig: true` in the field camera's `stood`), their shirts
printed on the rig as on the old figure (GT-4c). The review tool is `tools/beat-review.mjs gridiron field/<camera>`
(cameras: main, low, coach, huddle, bench, endzone, crowd, kick, tunnel, toss).

### How much each is seen (two games, by size on the picture)

| Key | Share | What it is now | Where |
| --- | --- | --- | --- |
| set (others) | 34.5% | stood still | sideline staff, coaches, officials between plays |
| set (players) | 27.0% | stood still (a hint of a stand verb) | between plays, the sideline's front rows |
| kneel (players) | 14.6% | kneeling | **the bench: men "sat" are drawn kneeling** |
| horn | 8.9% | the band's two-pose sway | the stands' band |
| shoot | 3.5% | a crouch | the camera crew |
| clap | 2.5% | two poses flicked | the sideline cheering |
| coach | 1.7% | stood, a whistle now and then | the head coaches |
| push | 1.4% | one drive pose | the line in its blocks |
| run (walk) | 1.4% | the reference run slowed | the walk back, jogging on and off |
| low | 0.9% | one stance | the line and the passer before the snap |
| run (fast / run) | 1.4% | the reference run | every run in a play |
| huddle | 0.7% | one bent pose | the huddle |
| kick | 0.5% | a place kick by its time | the kicker, warming up on the sideline |
| up, lunge, down, pile, dive, tumble, sprawl, throw, catch, jump, pocket, fair, signals | under 0.3% each | single poses or two-pose flicks | the plays themselves |

So the order of work is the standing figure first (61% between them), the bench, the sideline's business, then the
line and the stances, the walk and the run, the huddle, and on through every play move to the rarest.

### The catalog

Each line: the move, what a real one looks like (the reference keys), and the source. *Solo* is one body; *combo* is
two or more in contact (AN-30); *transition* is the way out of one and into the next.

**1. Standing about (solo; 61%)**
- *Between plays, a player*: weight on one leg and over to the other every few seconds, hands on the hips, hands on
  the knees bent over (tired, late), a hand to the helmet or the chin strap, pulling at the gloves, a slap on a
  team-mate's pads or helmet, a clap, a hop on the spot, talking, pointing out the next thing. Never two in step,
  never the same act twice running (AN-7, AN-8). Source: broadcast observation; Kickball's idle (kbmoves.js `idleAt`).
- *The sideline*: the same plus arms folded, a hand on a team-mate's shoulder, leaning on the knees, the helmet in
  the hand or on the hip, drinking from a cup or a bottle, the towel over the head. The head coach: the play sheet
  over his mouth, arms folded, a step up the line, the challenge flag. Officials: hands on the knees, arms behind
  the back, a step either way.

**2. Sitting (solo; 14.6%)**: on the bench, the thighs level and the feet flat, forearms on the knees, leaning back,
the helmet beside or on the knee, a towel; up off it (a hand on the knee, weight forward over the feet) and down on to
it (back to it, a look, down). Source: the get-up references already on the rig (kbmoves.js `UPS`, AN getting up).

**3. The sideline's business (solo)**: the band (a horn up, the bell swaying, marching in time), the camera crew (the
camera on the shoulder, crouched, tracking with the play), cheering (claps on the beat, arms up, a fist pump, a
jump), the trainers (kneeling by a man, a hand on him).

**4. The stances (solo; the line, the passer, the backs)**
- *Three-point* (the line; most common): feet shoulder width, the foot on the down hand's side back, knees and waist
  bent until the thighs and the back are nearly level, the down hand an anchor with little weight (offence) or more
  weight forward on it (defence: a push forward). Eyes up. Source:
  [Stance (American football)](https://en.wikipedia.org/wiki/Stance_(American_football)).
- *Two-point* (backers, receivers, ends): upright, knees and waist a little bent, weight off the heels, the outside
  foot back (receivers). Source: the same.
- *Four-point* (short yardage, the inside of the defensive line): both hands down, as much weight on them as the feet.
- *Under centre and the gun*: the passer's hands under the centre, knees flexed, feet shoulder width; in the gun 4.5
  yards back, hands up for the ball, the eyes over the defence. A defensive back's: staggered, chest and chin over the
  toes, hands near the hips, relaxed. Source: [VIQTORY: backpedal](https://www.viqtorysports.com/how-to-backpedal-in-football/).

**5. Walking and jogging (solo; transitions in and out)**: the walk back to the huddle, jogging on and off, the
personnel change; the walk of a tired man (head down, hands on hips as he walks). The gaits on the rig (AN-20 … 28)
by the speed the scene gives (`gaitRun`).

**6. The huddle (combo)**: a ring, bent forward, hands on the knees, the passer at the front of it, heads in; the break
(a clap together, out of it at a jog). Source: broadcast observation.

**7. The line (combo)**: *pass set*: from the stance a kick-slide back and out, staying square, feet outside the
hips, knees over the ankles, the post foot carrying about 70% of the weight on its instep, the punch up and out
off the kick foot without locking the elbows, the chin tucked; anchor and mirror after contact. *Run block*: off the
ball low, hands inside, driving the legs, the hips under. *The rush*: get-off, the swim, the rip, the spin, the bull
rush, the long arm. Sources: [Coaches Insider: the elements of pass protection](https://coachesinsider.com/football/the-elements-of-pass-protection-article/),
[USA Football: OL fundamentals](https://blogs.usafootball.com/blog/714).

**8. The passer (solo)**: *the drop*: three steps (a separation step on the throwing side, a crossover, the plant;
the release on the third), five (two crossovers, the plant, a hitch up), seven (one more), always straight back; from
the gun a one-step drop for a three, three for a five. *The set*: ball up at the chest in both hands, feet shuffling
under him. *The throw*: compared with a pitch, a shorter stride and a more upright trunk, the arm rotating more slowly
(the ball's mass), the shoulder turning earlier, the elbow leading (more elbow flexion and horizontal adduction
through cocking and release), less trunk and knee flexion after. *Play action and the handoff*: the ball out to the
back's belly and pulled back. Sources: [VIQTORY: 3, 5 and 7 step drops](https://www.viqtorysports.com/3-5-7-step-drops/),
[Fleisig et al. 1996, pitching against passing](https://coachsci.sdsu.edu/csa/vol133/fleisig.htm).

**9. Running with the ball (solo; a layer over the run)**: tucked high and tight, the fingers over the nose (the
bear claw), the ball against the bicep, the elbow in; both hands on it in traffic. The moves: the *juke* (head,
shoulders and trunk sell one way without slowing), the *spin* (a full turn round the tackler, the ball held in
tight), the *stiff arm* (an open palm out to the tackler's helmet or shoulder), the *high step* (the knees up away
from a dive at the heels), the hurdle, lowering the shoulder. Sources: [Human Kinetics: special moves](https://us.humankinetics.com/blogs/excerpt/special-moves-and-skills),
[Rudi Johnson's five pressure points](https://www.teamsnap.com/community/skills-drills/football/rushing/724-Rudi-Johnson-5-Pressure-Points-for-Carrying-a-Football).

**10. Coverage (solo)**: the *backpedal* (low, knee bend, the chest over the thighs, arms at 90 degrees in quick short
motions, short quick steps close to the ground, "not a backward run", a little faster than half speed), the *break*
(two to three steps at most: a plant and a directional step, the back foot anchored, hips square), the *turn and run*,
the *shuffle* and the jam. Sources: [STACK: backpedalling with Cal](https://www.stack.com/?p=90264),
[VIQTORY: backpedal](https://www.viqtorysports.com/how-to-backpedal-in-football/).

**11. The catch (solo, often a combo with the cover)**: at the chest or above, the hands shot out from the run with
the elbows tucked, thumbs and forefingers in a diamond, arms out so the ball stays in sight, a little give; below the
chest, a basket with the pinkies together, attacking it with the hands, the knees bent for a low one; from the side,
hands firm and the ball out in front; over the shoulder, late hands, high; the eyes on it into the hands; then the
tuck. Source: [USA Football: coaching the receiver, catching](https://blogs.usafootball.com/blog/6924/coaching-the-wide-receiver-catching).

**12. The tackle and being tackled (combo; by direction, speed, power and angle)**: track, prepare (the breakdown:
feet chopping, hips down, eyes up), connect (the shoulder on the thigh board, the head across and out of it), accelerate
(the hips through, arms rip up and clamp), finish (driving the feet, or the roll to the ground with the clamp). Head on,
from the side, from behind; high and low; the dive at the legs; the gang tackle and the pile; the runner's side of it:
driven back, spun down, falling forward, the ball held as he goes. The play's own rules (GM-36, MX-25) say which. Source:
[USA Football: tackling](https://usafootball.com/coaches-organizations/shoulder-tackling) (the five fights: track,
prepare, connect, accelerate, finish; thigh and drive, thigh and roll).

**13. Down and getting up (solo)**: lying the way the tackle put him (front, back, side), the roll to the knees, a hand
on the grass, up; helped up by a team-mate's hand (combo); slow up when hurt; the trainer's knee beside him. The
get-ups already on the rig (kbmoves.js `UPS`) by how he lies.

**14. The kicking game (solo)**: the *long snap* (the ball through the legs to the punter about 15 yards back in
about 0.65 to 0.75 seconds, at his waist; 7 to 8 yards to the holder; the snapper's head down, then up to block and
cover: [Long snapper](https://en.wikipedia.org/wiki/Long_snapper)); the *hold* (on one knee, the hands out, the ball
down and spun laces out); the *place kick* (on the rig from Kickball: kbmoves.js `kickMove`); the *punt* (two steps,
the drop, the leg through at full extension; support knee about 40 to 50 degrees at its deepest, kick knee about 64
degrees bent at contact, foot speed about 18 m/s, the follow-through high:
[Peacock et al. on the drop punt](https://pmc.ncbi.nlm.nih.gov/articles/PMC7657536)); the *fair catch* (an arm up and
waved); the kickoff's lines held then away.

**15. The officials (solo)**: the signals as the NFL's guide draws them: touchdown (both arms straight up), first down
(an arm out toward the goal), holding (a hand round the other wrist below the fist), personal foul (one wrist striking
the other above the head), pass interference, offside, false start, face mask, incomplete (arms crossed and swept), time
out, declined (arms folded); marking the spot, running with the play. Source:
[NFL: guide to the officials' signals](https://operations.nfl.com/the-rules/signals-intelligence).

**16. Celebrations (solo and combo)**: arms up and a jump, the spike, a finger to the sky, the flex, a dance the team
joins, the chest bump (combo), the hug and the helmet slap (combo); the crowd's.

**17. Before the game and practice (solo)**: warming up (high knees, a stretch, the kicker into the net, the passer
throwing on the sideline), the anthem (hand on heart, helmet under the arm), the coin toss, running out of the tunnel.

**18. Transitions (all of them)**: every key into every other blends from where the body is (AN-1) over a time by the
size of the move (AN-2), on the rig (AN-3), feet held (AN-4), turns through the angles in between (AN-5), with
anticipation and settle (AN-6), and three variants of anything that repeats (AN-7). The moments that pop now: the
snap (stance to run, every man at once), the throw (set to cock), the catch (run to hands up), the tackle (run to
wrap to ground), down to up, the whistle (run to walk), the huddle break (bent to jog).

### Grid Iron: built so far (8 December, evening)

- **Standing about** (1): players between plays, the sideline, coaches and trainers, officials, each with their own
  acts from a seed (gridmoves.js `standAt`; the plan of acts shared with Kickball, idleplan.js). Not while the play is
  live: a man stood still in a play is watching it.
- **Sitting** (2): the bench men sat on a bench (drawn under them), forward on the knees, back, or head down.
- **The sideline's business** (3): the band marking time with the horn up, the camera crew (on the shoulder or down
  on a knee), cheering (claps, a fist pumped, both arms up).
- **The stances** (4): three-point for the offence's line and the end, the defence's with its weight forward,
  four-point for the tackles on short yardage, two-point for the receivers, the back and the backers, the defensive
  backs' own, the passer under the centre or in the gun.
- **Transitions** (18, first part): every change of key blended over a time by the size of the move (AN-2: up off the
  grass or down on to it 0.36 s, out of the stance into the drive 0.24 s, into or out of a run 0.2 s, the rest 0.14 s),
  and the snap now blends out of the stance the man held set rather than switching in the first frame.

- **The huddle** (6): bent in the ring, hands on the knees, heads up to the man calling it.
- **The line** (7): the pass set (feet outside the hips, knees over the ankles, hips down, chest square, the hands up
  to punch), the run block (low, the back leg driving, the hands inside), the rush (low, one arm long, the other
  ripping up), each written on the rig from its reference.
- **The passer** (8): the set (the ball at the chest in both hands), cocked (side on, a short stride, the ball up
  behind the head with the elbow at shoulder height, the front arm at the target), the release (square, the hand
  ahead of and above the shoulder, the front knee braced, the back heel up) and the follow (the hand across and down,
  the back leg coming through), from Fleisig's comparison of the pass with the pitch.
- **The wrap** (12, first part): the shoulder on the thigh, the head across and up, the arms clamped, the feet driving.
- **The kicking game** (14, first part): the holder on one knee with the hands to the spot, the punter's leg up
  through the ball at full extension.
- **The officials** (15, first part): first down, holding, interference, personal foul, face mask.
- **Celebrations** (16, first part): the spike, a finger to the sky, both arms up, hands on the hips.
- **Down and up** (13): lying written on the rig (on the back from a shoulder through him, on the chest wrapped and
  taken down or in the pile, laid out going over and in the dive at the legs), up through the kneel.
- **Coverage** (10, first part): a defensive back or backer dropping early in a pass play backpedals facing the line
  (the stride run backward, short and low, at most a little over half speed); faster or later he turns and runs.
- **The catch** (11): the hands to the ball's real point, the body by its height: low, down in the legs with a
  basket (the pinkies together, the elbows out); at the chest and above, the diamond (thumbs in, elbows down and in,
  the arms out so the ball stays in sight); over the head, up on the toes with the arms up.
- **The ball in hand** (the owner's direction, 8 December: running, passing and catching are most of the game, so the
  ball is in them as Kickball's is): a football drawn as part of the body (body.js prop, shape 'football'), at the
  passer's chest, in his throwing hand, tucked along a carrier's forearm, in a catcher's hands, under or reached out
  by a man going down with it.
- **Playing, not posing**: in a live play a man not moving is in his athletic position (the backer's stance from
  VIQTORY's linebacker coaching: chest over the knees, weight on the balls of the feet), never stood flat footed; the
  catch and the throw on the move are their upper bodies over the legs still running (only the sideline's practice
  stands flat footed for them).
- **Going down with the ball** (GM-39): tucked and curled on it, or reached out ahead in the hand for the ground at the
  risk of the strip, by his aggression and what the ground decides. **The tackler's dive** is its own: the shoulder
  leading, the head across, the arms reaching low round the legs, not a fielder's layout.
- **References used in this pass**: the IJSPT study of eight quarterbacks' passes (Kinematic sequencing of the
  football pass: shoulder abduction about 112° and external rotation about 134° before acceleration; the elbow from
  about 100° to 31° through acceleration, about 121° at release; the stride knee 29° to 46°; hip-shoulder separation
  about 20°); the AP piece with NFL coaches on stretching for the goal line; VIQTORY's linebacker stance and start;
  USA Football on catching. **Footage, watched frame by frame** (Claude in Chrome, YouTube, stepped and paused):
  *Drew Brees slow motion throwing mechanics* (Pastime Athletics; side on): the set, the ball up to the ear in both
  hands with the front elbow high (now the `load` key between the set and the cock), the release high with the arm
  near straight up and forward, the front arm tucked, the weight on the front foot (the release raised to match), the
  follow down across to the far hip with the back foot off; *RB drills with Saquon Barkley, agility and ball security*:
  the ball high against the chest, the elbow clamped, the nose up at the shoulder, the free arm out for balance, the hips
  low and the base wide in a cut ("flow to the ground, low"); *Bobby Wagner slow motion tackle*: the tackler low, the
  legs driving in a long stride, the head across the runner's chest, the arms wrapped round his back; the runner curled
  over the ball going down. Each is checked against the rig's poses on the model sheet (tools/grid-sheet.mjs).
- **The tackle's full range** (12, the owner's direction: low, high, from behind, spun, tripped, at any speed): the
  engine already knows each tackle's direction (front, side, behind), height (low, high), both men's speeds and its
  kind (a hit through him, a spin down, a trip, even pads bouncing off); now both men's poses come from it. The
  runner: driven back over on his back, pitched forward with the legs bound, over the top with his legs taken, rolled
  on to his side, spun down, stumbling with the hands out for the grass, knocked back off even pads. The tackler: the
  wrap driving through, the dive at the legs, round the waist from behind riding him down, flat out with a hand at the
  ankle, piling on, bounced off. Both carry the momentum the engine gave them (the fall and the lie down the way the
  two were going, GM-36); the ball as GM-39 has it.
- **Together as one unit** (AN-30, AN-31; the owner's direction: tackles, blocks, piles, huddles and celebrations
  are played together): every group in contact is drawn into one depth-tested layer, each body's parts numbered apart
  (body.js `pb`), so limbs interleave where they meet and each keeps its own outline: neither body loses or gains
  volume where they touch. The huddle is shoulder to shoulder (1.2 yards out, not 2.1) and one unit; the team-mates
  round a scorer close enough to touch, one unit with him.
- **The line's fight** (7): each rusher by his own move (the bull rush, the dip and rip, the swim, the hand fight),
  the pass blocker sitting into his anchor as the push comes, the run blocker driving: shoved through with the whole
  body in each man's own rhythm, never a held pose.
- **The helmet** fits every head at one real size on the head's own crown (GT-4d).

Next, in order: the walk and the run on the rig's gaits (5), the huddle (6), the line's blocks (7), the passer's drop,
set and throw (8), the carrier's tuck and moves (9), coverage (10), the catch (11), the tackle and being tackled by
direction (12), down and up (13), the kicking game (14), the officials' signals (15), celebrations (16), the pre-game and
practice (17), and the rest of the transitions (18).

### Grid Iron: the matchups' moves (GA-6)

The sim decides every move by a matchup of power, speed, agility and technique (MX-7); the picture plays the move that
won, at the moment the sim has it, eased in and out over its own time rather than switched. Each is laid over what the
man is already doing, so the legs keep their stride and the weight carries through.

- **GA-6a The carrier's move** (MOVE_NAMES.carry, and the misses he makes), 0.25 s before to 0.4 s after:
  - power, the stiff arm: the free arm locked out at the tackler, the ball tucked high and tight;
  - speed, the burst: the trunk down over the drive, the shin angle, the stride kept;
  - agility, the spin: low, the free arm round, his heading turned all the way round and back to where he was going;
  - technique (and a cut the tackler cannot turn with), the cut: planted on the outside foot, the hips sunk under the
    shoulders, leaning the way he goes;
  - the hurdle over a low tackle: off the grass, lead leg out, trail leg tucked;
  - the stumble out of a trip: pitched forward, the hands out, still going.
- **GA-6b The man it beat**: stiff armed or hurdled, on the grass; outrun, diving at air; juked or spun, lunging at where
  the carrier was.
- **GA-6c At the passer**: the sack won by agility, and a hand at the arm as it comes through (armhit): the rusher's arm
  up and brought down over the throwing arm at the ball. A passer with a man on him (hurried) lets it go falling away,
  the weight on the back foot.
- **GA-6d The catch adjusted** (GM-28), by the trait that got him there: speed laid out for it and off the grass;
  agility turned back to it over the shoulder; power up over the man; technique stretched to it with the toes kept in.

Review: `node tools/grid-seq.mjs <out.png> [z] [yaw]` draws each move through its time; `tools/grid-sheet.mjs` the poses.

### Grid Iron: nobody pops up (GA-7, 9 December)

- **GA-7 Up off the grass, often with a hand.** A man on the grass at the whistle lies until the pile comes apart, then
  gets up through the kneel (on his chest: hands and knees, a knee, up; on his back: sat up, a knee, up), never in a
  frame. About two in three are helped up by the nearest team-mate within 7 yards: he jogs over, bends and reaches down
  (helpA), takes the hand and pulls as the other comes up (helpB), the two moving as one; the man down waits for him.
  The test walks every between-plays stretch of a game: no man goes from the grass to standing without the get-up, and
  a fair share are helped (`tests/gridiron.mjs` GA-7). Review: `node tools/grid-seq.mjs` ("get up", "helping up" rows).
- **Kickball, to come back to:** its motions show ridge tops (a hitch at the top of a stride or a rise, where a pose
  holds then turns). Noted to fix; Grid Iron's motions are built as full-body, full-weight moves, and each move's
  transitions are captured in the rig and the capture process rather than switched.

## An animator's review (9 December)

Judged the way a 3D animator dailies a shot: does the weight read (where the mass is, what is carrying it, how it
arrives and leaves), and do the interactions work (who touches whom, and whether the contact moves both bodies).
Watched on the broadcast from a close camera on the play (a review camera added for this: `DEBUG.cam`, used by the
scratch tool rev2.mjs; the run, a completed pass, a sack, a punt and its return, a try, a long touchdown), on the
model sheets (`tools/grid-sheet.mjs`, every standing, stance, line, passer, tackle and fall pose from three sides),
the move strips (`tools/grid-seq.mjs`) and, for comparison, Kickball's roll as broadcast.

### Working

- **The run with the ball.** Stride length, lean and arm drive read as an athlete at speed; the ball high and tight;
  on the long touchdown the chasers and the carrier all carry their own pace, and the scorer eases from a sprint to a
  walk into the end zone over about a second rather than stopping dead. This is the rig's gaits doing their job.
- **The pass.** Load, cock, release and follow read in sequence: the weight goes onto the front foot at the release
  and the back leg comes through in the follow. The ball leaves on the arm, not before it.
- **Falls by momentum.** Tacklers and runners go down the way the hit sends them (driven back, pitched forward, rolled
  on the side, the dive at the legs); the sack's diver lays out and the passer goes down under him.
- **Getting up.** Nobody pops up: through the kneel, a team-mate often there with a hand (GA-7).
- **The cut, the burst, the spin, the hurdle and the punter's leg** on the sheets have clear lines of action and
  read at broadcast size.

### Not working, and how I would fix each

1. **Standing has no weight (the most seen thing on screen).** The rest stance and the weight shifts (onL, onR,
   square) stand with locked knees, the pelvis level and the hips over the middle of the feet: a weight shift that
   doesn't shift. *Fix:* contrapposto in the shifts: the hips 3–5 cm over the standing foot, the pelvis dropped
   5–8° on the free side, that knee bent 10–15° with its heel light, the shoulders tilting against the pelvis; the
   rest stance with soft knees (5–8°). Then the shifts move from one foot to the other through the middle over
   0.4–0.6 s, the hips leading and the shoulders following a beat later (overlap), instead of a blend between two
   level poses.
2. **Bending over with straight legs.** Hands on the knees (players and officials), the huddle and the passer under
   centre all fold at the waist with the legs near straight and the head below the hips: it reads as touching the
   toes, and the weight sits in front of the feet. *Fix:* hinge at the hips with the knees bent 30–45°, the hips
   pushed back over the heels, the back flat, the hands on the thighs just above the knees and the head up. Rewrite
   `knees`, `huddle` and `under` with the legs placed by IK (as Kickball's catcher crouch was) and check the weight
   over the feet (the sheet's balance check, as BR-7 does for the stands).
3. **Contact arms reach at nothing.** The run block (drive), the rush, the anchor, the bull rush and the wrap all hold
   their arms straight out at shoulder height, the same in the sheet as in the play; in a block the hands go past the
   man and in a tackle they never close round him. Two bodies in contact read as two people near each other.
   *Fix:* AN-30's contact points on Grid Iron's pairs: each pose names where its hands go on the other man (a block:
   both palms on the numbers, elbows bent and in; the bull rush: locked out into the chest; the wrap: the arms round
   his back at the far hip, the head across his chest) and the arms are solved by IK to those points on the partner
   every frame, so a man driven back is driven back by the hands that are on him.
4. **Bodies merge in piles and gang tackles.** Helmets and shoulders pass through each other where three or more go
   down together, and everyone in a pile lies in the same pose. *Fix:* place each man in a pile from the one under
   him (a body's radius apart, stacked on him, his head to one side of the man below), and give the pile three or four
   lying variants (on the side over him, an arm across his back, a knee down beside him) picked by who he is.
5. **The passer skates in the pocket.** When he slides, steps up or drifts he keeps one held stance and the whole body
   translates: no steps. *Fix:* any movement of a set man over a few centimetres a frame goes through the gaits'
   shuffle and step (the feet held on their prints, one lifting while the other carries), as the defensive backs'
   backpedal already does; the set pose rides over it as a layer (the ball at the chest).
6. **Units move in lockstep.** On the try the two lines are a row of the same pose at the same moment (a chorus
   line), and at the snap the line comes out of its stance together to the frame. *Fix:* each man's get-off from his
   own reaction (his technique and agility, as the sim already has it) as a delay of a few frames, and two or three
   variants of the line's poses per man (AN-7).
7. **The officials are statues.** In the play they stand upright and still with the arms hanging; between plays the
   only act is the toe-touch of item 2. *Fix:* the officials' own idles (hands on the knees done right, arms behind
   the back, a step either way) and in a play the stance officials hold: knees soft, hands on the thighs, the weight
   forward, turning with the ball.
8. **Holds at the top of a move.** Kickball's roll holds its follow-through still for most of a second and then
   switches into the arms-out reaction in a frame or two (the "ridge tops" noted earlier); Grid Iron's follow-through
   and the scorer's arm up hold the same way. *Fix:* no held pose without a moving hold: settle past the end pose and
   back (AN-6), let the arm drift down under gravity, and blend into the next pose over its own time (AN-2), never
   from a frozen frame.

### Order I would take them in

By screen time and how wrong they read: 1 and 7 (standing; most of every broadcast), 2 (the same poses used by players,
officials and the huddle), 3 and 4 (contact is the heart of the game), 5, 6, 8. Each with a sheet first, a check that
fails the old pose (weight over the feet; hands on the partner within a few centimetres; no two bodies' spheres
crossing in a pile; no set man moving without a step; no two men of a unit in the same pose on the same frame), then
the broadcast.

Also found on the way: the booth called a sack as the passer sacked by himself ("Sling is sacked by Sling"): the
sack's record names the passer as `by` and the rusher as `of`. Fixed in the play by play.

## Weight in every pose (9 December)

The owner's direction: weight is the issue to settle before more frames, because weight is in every pose and frames
cannot add it. It is exaggerated, and it is the whole body: an athletic position is knees, hips, chest, arms and head
together. In a block or a tackle the weight shifts and is uneven, never one rigid height or one direction. Turning
means the feet move, or you fall. The man with the ball does not get spun round by the tackle on him. The area a man
can attack from grows noticeably with his pace (how far he can dive to make a play, a dive being its own state with
its own outcomes), which helps a chaser. Players' weights vary widely, and the animation shows it. And a man landing
on the grass squashes, stretches and follows through rather than freezing in a pose.

| ID | Requirement | Check |
| --- | --- | --- |
| GA-8 | **Weight in every pose** (`js/ui/weight.js`, applied to every Grid Iron figure as it is drawn, `drawSport` o.wt): **athletic** is the whole body loaded and exaggerated (the hips back and down, the thighs toward level, the chest out over the knees, the head up, the arms up and ready; deeper for a big man), the stances and idles rewritten to it (hands on the knees with the knees bent and the back flat; the huddle; under centre; the passer's set; the pass set; the backer's and the corner's stances); **leaning on what moves him** (into a start, sat back on a stop, into a cut with the outside leg loaded, more for a big man); **in contact** each man's own rhythm, the weight going foot to foot and the hips rising and sinking, driving with the back leg long or sat back losing ground, the hands on the other man's chest (not held out at nothing); **down on the grass** squashed on the hit, a rebound off it, the arms, legs and head following through and settling over about half a second, a big man harder and slower, a light one springier; **his weight always** (a big man's carriage heavier). | Auto (`tests/gridiron.mjs` GA-8) · Lab (`node tools/grid-weight.mjs <out> heft\|ath\|push\|land\|lean`) |
| GA-8a | **Heft**: every man's weight from his position's build and his strength (a nose tackle 1, a guard 0.95, a back 0.4, a corner 0.15, a kicker less); his flesh drawn by it (a big man's trunk, hips and thighs broader and his belly fuller, a light man leaner) and every weight effect scaled by it. | Auto · Lab |
| GA-9 | **Turning moves the feet**: a man set in a live play whose facing swings round (faster than about 90° a second) steps round with it; he never pivots on the spot. **The man with the ball** in a tackle keeps his own heading: he is not spun round to face the man on him. | Lab |
| GM-31e | **The dive grows with his pace**: past his arms, how far he can launch himself at the man he is chasing (his closing speed times a quarter of a second, more for the agile: nothing stood still, about two yards flat out). A chaser who reaches the carrier only with his dive lays out at the legs (a low tackle); missed, he is on the grass a second. His reach's lunge grows with his pace a third more than before (0.08 yards for each yard a second, was 0.06). The developer's rings show the dive dashed outside the reach. | Auto (GM-31e) · Lab |

Still to come from the review: contact points for the wrap and the pile (the pile's bodies placed on each other),
the passer's steps in the pocket, a unit's get-off by each man's reaction, the officials' own stance, and moving holds.

## The principles in every pose (9 December, later)

The owner's direction: address the not-working list through weight and the change of weight, by the animation bible:
squash and stretch, follow-through, exaggeration and, above all, anticipation (the animation before the animation:
the play is already known, so every action can be wound up before it happens). Review the twelve principles, make
the rig carry them as far as it can, and drive the passes by them with an iterative critique. Every player in the
games and every actor in the scenes holds to them, holds included: nothing ever freezes.

### The twelve principles, and where each lives on Grid Iron's rig

| Principle | How it is carried | Where |
| --- | --- | --- |
| Squash and stretch | the trunk and limbs shortened on a landing, a hit or a stop (their flesh thickened to keep the volume), stretched on the drive out of a start; the gaits' own squash at mid-stance | weight.js §4, §7; bodyanim.js |
| Anticipation | from the play's own future: a man about to go dips and rocks back, the arms back; about to leap or dive, the deep crouch with the arms thrown back; about to hit, coiled low with the arms cocked. Loaded to its deepest just before the action, released into it | weight.js §6; the channel looks up to 0.45 s ahead |
| Staging | the cameras and the director (GB-1, GB-2, the replays) | the broadcast |
| Straight ahead and pose to pose | key poses written on the rig and posed to references; the engine's tracks drive the in-betweens straight ahead | gridmoves.js; gridsim.js |
| Follow-through and overlapping action | after any change the body carries on past the new pose and springs back, the head, the arms and the legs each a beat later than the trunk; a stop throws the chest over the feet; a landing flings the limbs on | weight.js §4, §7 |
| Slow in and slow out | every blend eased (AN-2), the springs damped | channel blends; weight.js |
| Arcs | the gaits' paths (BR-8), the ball's flights, the dives' arcs through the air | gaits, the scenes |
| Secondary action | the breath, the weight drifting over the feet, the heads' soft parts (AN-5 notes), the hands working on their own beat in a block | weight.js §3, §9 |
| Timing | a big man's wind-up deeper and longer, his settle slower; each man off the snap by his own reaction (never a unit on the same frame); 24 frames a second | weight.js; the channel's get-off |
| Exaggeration | athletic stances deeper than life, leans into starts and cuts at twice a measured lean, wind-ups and squashes sized to read at 160 × 120 | throughout |
| Solid drawing | the anatomical rig, the round heads at one volume, each man's flesh by his weight | body.js; weight.js heftBody |
| Appeal | each team's look and mark, each man's animal, no two the same in a pile or a hold | the kit, weight.js §8 |

### The not-working list, by weight

| # | Was | Now |
| --- | --- | --- |
| 1 | standing with no weight | contrapposto shifts; a moving hold on every man on screen (the breath, the weight drifting foot to foot), more of it after effort (GA-8, GA-10) |
| 2 | bent over with straight legs | the hip hinge with the knees bent (GA-8) |
| 3 | contact arms at nothing | a block's palms in his chest; a wrap's arms round the carrier's back and far hip, the head across (GA-8, GA-10) |
| 4 | bodies merged in piles | each man comes down a body's width round the man under him, a layer higher, his head toward the runner, and no two lie alike (GA-10) |
| 5 | the passer skating in the pocket | any step is a step: the set is laid over the feet stepping (GA-9) |
| 6 | units in lockstep | each man off the snap by his own delay (0.03–0.14 s); the breath and drift on their own rates (GA-10) |
| 7 | the officials as statues | the crew in the play in their stance (knees soft, hands on the thighs, the weight forward) and breathing; their idles between plays (GA-10) |
| 8 | holds frozen at the top of a move | no hold is still (the breath and drift), and every arrival settles past its pose and back (GA-10) |

| ID | Requirement | Check |
| --- | --- | --- |
| GA-10 | **The principles in every pose**: anticipation before every go, leap, dive and hit, taken from the play's own future; follow-through and a settle after every change (a stop, a hit, a start's stretch, any arrival); a moving hold on everyone, all the time; no two in a pile alike; each man off the snap on his own time; the crew in their stance in the play. | Auto (`tests/gridiron.mjs` GA-10) · Lab (`node tools/grid-weight.mjs <out> ant\|ft\|breath\|pile\|wrap`) |

### The critique, pass by pass

- **Pass 1 (sheets)**: the anticipation read too little: the knees went but the hips did not go back, so a dip read
  as sitting. The pelvis now tips with the wind-up (the hips back as the knees go) and every value was doubled: the
  go's dip, the leap's crouch with the arms thrown back and the hit's coil now read at sheet size.
- **Pass 2 (sheets)**: the stop's follow-through was a twitch. The chest now goes well over the feet, the arms swing on
  40°, the knees squash under it and the pelvis tips; it settles inside 0.7 s.
- **Pass 3 (broadcast, close camera)**: the athletic stance under the anticipation sat too deep on the stances already
  deep (a crouch to a squat); the layer's athletic share on a set stance came down to a third. The pile spread round
  the runner instead of through him. The cost: about 38 ms a frame in Node for a busy snap, no worse than before.
- **Still to judge on the broadcast by eye**: the wrap's arms from the front (the sheet has no partner to wrap), and
  whether the get-off delays read as a line coming off the ball rather than a stutter.

**The other sports**: weight.js is shared (`drawSport` o.wt, o.heft). Each sport adopts it on its own pass, as the
one-sport-at-a-time process has it, giving each figure its own seed and time so its breath and drift are its own.
Kickball's roll and kick are being worked in another session; its ridge tops (the frozen holds) are what §7 and §9
answer.

## Watched live: the jank (9 December, evening)

The Grid Iron match was run in Chrome on the TV lab (`tv.html`) and timed in the page (each frame's time, the long
tasks). The TV takes 24 pictures a second, so a picture has about 41 ms; a busy snap took about 45 ms in the browser
(a frame every 50 ms, two out of three frames late), and some beats were far worse. What was found, and what was done:

| Where | What it was | Fix | Before → after |
| --- | --- | --- | --- |
| Every figure | The rig's skeleton (`fk`) worked out about 600 times a picture: the eleven points converted to the rig by searches that turned the whole body to line up the trunk, the head and each foot; the skeleton built again for the drawing's own pass | The turns done on the frame's axes, not built and multiplied; the searches ask for the trunk alone or the legs alone; a figure's skeleton worked out once for both its passes; the limits held from a table laid out once | a busy snap 40 → 25 ms a picture in Node; the same pictures to the pixel |
| The first picture of a game | Each head's volume (to size the heads alike) counted by asking every ball of every point of a grid: 2.6 s, once | Each ball marks the points inside it | 2.6 s → 0.07 s, the same volumes |
| The slow-motion replay from the sideline | The hand-held camera stood among the men on the sideline, one of them 1.3 m from the lens: the picture a shirt (a blank screen) and up to a second a picture | A man stood four pictures tall and more is the camera's blind and is left out: whoever is past him shows (`fieldcam.js` stood) | 300–1000 ms → about 60 ms a picture, and a picture of the play |
| Close shots (the run-out from the tunnel, the coach) | The shirts' print: every pixel of a big shirt asked every edge of every letter whether it winds round it | The letters cut into bands across; a pixel asks only the edges at its own height | the tunnel 90 → 20 ms a picture; the same print |

In the browser after the first two: a frame every 17 ms half the time, the 95th in 100 at 33 ms (from 50 and 67).
The rest of the hitches are a code path's first use (the first card, the first line-up): a single picture each.

### The owner's notes on it, worked through (9 December, later still)

The owner's direction: a player's shirt should be part of his model (a texture made once), not worked out each frame
from who he is and where in the shot; anyone not in the shot, or hidden, should not be drawn; the first frames of a
shot should be made ahead as part of the production's timeline; and if the principles can't be seen at the TV's size,
that says there is not enough exaggeration, and the monitor held up close can be shown bigger.

| Note | What was done | Where |
| --- | --- | --- |
| The shirt as the model's texture | Every man's print (name, number, mark, front and back) is baked once into his own texture, 96 texels to the trunk's length, in the trunk's own units so one texture serves every size and pose; drawing him reads it. Baked a few rows at a time in the TV's spare time before he is first seen (every man of both squads, queued when the game's channel is made); until it is done the print is worked out as before. A texel is under a pixel in the closest shot; against working it out, 0.8% of the shirt's samples differ, at the letters' edges. | `athlete.js` printer, bakePrint, bakeSoon |
| Also found asking per pixel | The ground's team mark and the shirt's mark looked their mark up (a whole JSON key) for every pixel; each man's print looked up by a key built from his whole kit, every figure every picture. Each is now remembered per team and per man. | `gridiron.js` markAt; `kitprint.js` |
| Not in the shot, or hidden | Each figure says where on the picture it can reach (from its eleven points, the flesh round them, the helmet and its outline) and where it is solid (an upright man's lower trunk, narrower than any trunk from any side). The cast looks near to far first: a man whose whole reach is off the picture, or behind the solid trunks of men nearer the lens, is not made at all (only his shadow is cast). Over 433 frames, pixel for pixel the same picture. Measured: of 58 bodies a busy frame made, 54 now (11 were wholly hidden, most behind the graphics or in the sideline crowd, which this does not yet know about). | `fieldcam.js` figureCull, the cast's flush |
| Drawn as one when they come together | Already so (AN-31): a tackle, a block, a pile, the huddle go into one layer and are painted once. Each body in it is still posed on its own. | `gridiron.js` paint |
| Level of detail | A small man is converted to the rig from his points rounded to a third of a pixel at his size, and a conversion already made from the same rounded points is used again; under about sixteen pixels tall, the feet's steps through a blend (under half a pixel) are left out. | `sportbody.js` convert, rigOf |
| The production's timeline | What the broadcast will need is made ahead in the TV's spare time, ahead of the league's practice and anything else waiting: the cameras' following over the whole game (worked out a slice at a time; a moment asked for before it is reached is worked out only that far), the gaits and the heads on the rig, every shirt's texture. Measured shot by shot over a game in Node: the first frame of a shot now costs about what the rest of it does (the first pre-game card is the one left, once a session, the code's first run). | `spare.js` (soon), `follow.js` followTrackAhead, `gridiron.js` |
| Exaggeration by size | The weight layer's wind-ups, leans, settles, contact sway, landings and moving holds are pushed further the smaller a man is drawn: 1× at 32 pixels tall and over, up to 1.6× at a dozen. At a dozen pixels the change is a pixel or two of silhouette (a deeper crouch, a further lean); most of what the principles do lives in the close shots and the replays. | `weight.js` X, `sportbody.js` |
| The monitor held up close | Held, the set now fills up to 88% of the screen's height (it was 75%): every pixel of the picture larger. | `bookui.js` lift |

## Kickball: the plate on one clock (9 December 2026)

The roller, the catcher and the umpire each go through an at-bat as one timeline (`js/ui/kbplate.js`, the catcher's and
the umpire's plans in `js/ui/channels/kickball.js`), from the umpire calling the kicker up to the last roll; the roll
camera, the call after it and the close-ups between are cameras on it, so nobody is put back into a stance at a cut.
Checked with `tools/anim-states.mjs` (AN-0): no figure at the plate holds one or two shapes over any 1.5 seconds.

- **The roller**: takes the ball back from the catcher (hands up to it, pulled in), walks back to the top of the strip
  (turned round, or backing up when short of time), over to this roll's line, a fidget by their manner, rubs it up,
  leans in for the call with the ball hidden behind the hip, a nod (now and then one shaken off first), checks a runner
  who might go (their running speed and power) once or twice and then quickens to the plate, sets, and rolls. The ball
  is in their hands throughout, by hand. Each roller's routine is their own (methodical, quick, restless: something
  different each time), from their name and number.
- **The catcher**: the crouch's weight never still (three shapes in turn), the call given with the fingers, the target
  worked, down on the roll as it comes with the ball going into both hands, pulled in, up and thrown back on the rig,
  set up on the next roll's line while up.
- **The umpire**: stood shifting between rolls, set over the catcher for each roll, up for the call: a strike punched
  out, the out a fist up, a foul both arms up, ball four an arm to first, a kicker called up with an arm out.
- **Open**: the kicker is next (his own routine between rolls, out of the box and back, no stance swapped in at a cut);
  then the rest of the broadcast's figures, sport by sport, through the same check.

## The animation viewer (Build → Animations, 15 December 2026)

Every animation the game draws people and beasts with is in one list in the build menu (`js/ui/animlib.js`, shown by
`js/ui/animviewer.js`; loaded the first time the tool is opened). About 800 entries, each calling the sports' own code,
so what plays is what goes on air:

- **Close-ups (Globall, Kickball)**: the eight-drawing strides, the rig's runs by speed (walk, jog, run, sprint, arms back),
  starts and stops, the two-pose swings, the dive out of a sprint on the state animator, every key pose of `F`.
- **Kickball**: the roll (three deliveries, three paces), the kick (four kinds, either foot), the throw (flip to heave,
  either hand), catches on the run, the trot's celebrations, the ready and split step, standing about, the ways up, and
  every pose written on the rig.
- **Grid Iron**: standing about by who he is, the sideline, the matchups' moves, runs with the ball, catches, tackles,
  helped up and the line (two men drawn as one unit), and every pose on the rig.
- **Prize Packing**: every pair pose (two packers drawn in one depth pass, the grips on the other), each hold's whole move
  (grip, air, top, hold, end through the bout's in-betweens), every idle, every figure.
- **DribbleHoops**: the clips (shots, dunks, layups, passes, rebound, juke), the runs and dribbles, the stills.
- **Beast Racing**: every beast through each gait, the gate break and the winner's circle.
- **Kickball high camera**: the small figures' doings and runs.

Each can be played, paused, stepped a frame at a time (24 a second, the picture's), scrubbed and looped, at the game's
speed (its base state) or slowed; it shows the frame number and count, the drawing or key shown, and how the game times
it (frames a pass, drawings a second). A figure can be shown on any sport's body, or all five side by side, as any
animal, from the side, three-quarter, front or back, larger, with the camera on the body or fixed over ground marks.

**Transitions**: any animation can be run into any other of its family (the same number of bodies) and back, a set
number of passes each, by the game's own blending: the close-ups' state animator (`animstate.js`, with its wind-ups and
settle), Packing's in-betweens (`bridgedPair`), the hooper's eased keys, the high camera's eight-frame blend; the steeds
change gait at a frame. The blend time defaults to the game's (AN-2, by how far the body goes) and can be changed. The
starts, stops, get-ups and holds' chains are transitions the game plays as animations of their own, and are in the list
as such. Checked by `tests/animlib.mjs` (every entry draws; every entry runs into another and back).

## The principles, frame by frame (15 December 2026)

The owner's notes, reviewing in the viewer: an idle has as many frames of its own as it has frames, none a copy of the
last; every animation plays at one frame rate; no transition rushes a limb or a joint faster than it can go, or jitters
it; the twelve principles of animation (Thomas and Johnston, *The Illusion of Life*) are the measure for every frame,
squash and stretch, follow-through, exaggeration and anticipation above all.

| ID | Requirement | Check |
| --- | --- | --- |
| AN-40 | **One frame rate.** Every animation is posed afresh at the picture's 24 frames a second. Nothing steps through drawings at a rate of its own: the highlights' runners and referee (eight drawings at 15 and 13 a second), the stand's two-drawing flip (2 a second), the keeper's sat slap and the scorer's roar (4), Kickball's flip books (8, 7, 4.5) and its coaches' arms (4) are now mixed one drawing into the next every frame, or swung (`swing()`). Left as they were: the far cameras' sprite sheets (a few pixels each) and the faces' mood drawings. | Auto (`tests/animqa.mjs`) |
| AN-41 | **Nothing snapped or flicked.** No pose rounded to the whole pixel or unit before it is drawn (Packing's idles and pairs were snapped, so a slow idle held for frames then jumped a pixel; the keeper's bob moved by whole units); no swing held at its ends (the last 15% of each beat was a held frame); the held one's thrashing at a pin on smooth curves, not a pixel flicked back and forth; a grip's hand put on the other's near joints weighed by nearness, not flicked between the nearest two. | Auto · Lab |
| AN-42 | **A moving hold under every pose.** Nobody is ever still: weight.js's breath and drift (§9) under every close-up figure (the body above the hips: a planted foot stays planted), now with the head looking about and the two elbows a quarter beat apart (so one is always moving); a breath and a hand's drift under every Packing idle and every high-camera doing; the hooper's free hands on a small circle. Every idle and loop has every frame its own. | Auto (`tests/animqa.mjs`: 183 loops, every frame its own) |
| AN-43 | **No transition rushes a limb.** A blend takes no less than a body needs to get there (`animcheck.js minBlend`: every joint within its speed, every knee and elbow within its folding rate, a foot that steps at least eight frames in the air), in the close-ups' state animator, the high camera's blends and the speed-limited swings; the viewer's transitions are measured on the joints as drawn and lengthened until nothing in them goes faster than a body can. On the rig, a foot stepped through a blend is lifted and set down on a smooth arc (it sprang up and slammed down), the step spread over the blend's last 55%; Packing's idles and grips eased through a blend with the bodies, not switched with the figure. | Auto (`tests/animqa.mjs`) · Lab |
| AN-44 | **The twelve principles, judged.** Every frame of every animation and transition is judged (`js/ui/animqa.js`) where a machine can judge it: squash and stretch (the trunk's give), anticipation (a move the other way before a burst), follow-through and overlap (the hands and head going on after the hips stop), slow in and out (no joint starting or stopping dead at a key), arcs (no sharp corner at speed), secondary action (something alive where the body is still), timing (24 a second, every frame its own, no joint over its speed, no fold over its rate, no jitter), solid drawing (the knees, hips and neck inside a body's range); staging, straight ahead and pose to pose, exaggeration and appeal by eye. The viewer shows the twelve for what is playing, outlines the frames that break one, steps to the next, and draws the arcs (the head, hands and feet through the pass) and an onion skin (spacing). | Lab (the viewer) · Report |

The limits (m/s, the hips against the ground, the rest against the hips): head and neck 6, hips 11, elbows 12, knees 13,
hands 20, feet 22; a knee or elbow folds at most 2,000°/s (a kick's knee straightens at 1,100–1,900).

**What is left** is the fix list, `docs/ANIM-PRINCIPLES.md` (`node tools/anim-principles.mjs`): the moves that still
break a principle (joints over their speed in the tackles and Packing's holds going on, knees jittering in the rig's
moves and in poses converted from the eleven points, the converter's elbows flipping in a few swings), and the
transitions with something left in the blend's own path. `tests/animqa.mjs` holds the transitions to no more than
were left on this date (20 too fast, 74 jitter of 637 tried: 136 before Packing's stepped frames stopped holding a
frame on a rounding), to be lowered as they are fixed.

## Seen at the game's size, with weight in it (15 December 2026)

The owner, reviewing: the animations cannot be judged at the size the games draw them (Globall's pitch, Grid Iron's
main camera, Kickball's high camera); a body that falls or lies down has no effect on the ground and no weight; the
classics and highlights only blow the footage up, so many are dead shots; the players look rigid (a stiff back, runs
with little or no lean, exaggeration ignored); and the gaps left between the moves are to be filled, the obvious first.

| ID | Requirement | Check |
| --- | --- | --- |
| AN-45 | **Seen at the size the game draws it.** The viewer (Build → Animations) shows any animation through each camera it is drawn by in the game (*Show it on*): close up, and at the game's own sizes (Globall's pitch 9 px, Kickball's high camera's small figures, Grid Iron's main 6 px, end zone 13 px and low 16 px). Globall's pitch is drawn in the posed small figures (`kbmini.js`) at 9 px, posed every frame (it was two-drawing sprites). Grid Iron's cameras are seen from their own angle, as the broadcasts' are: the main camera about 15° down and side on, the end zone's about 18° down and end on, the low camera at the field's level. | Lab |
| AN-46 | **The ground takes the weight.** A body coming down onto the ground lands with its weight: squashed on the hit, a rebound, the head, hands and feet flung on and back a beat after the trunk (`js/ui/impact.js landed`; on the rig weight.js §4, now for a body face down as well); and the ground shows it, dust and turf thrown out low either side (grass, dirt) or a slap ring on the mat (`dust`), as hard as it came down, gone in under a second. In Globall's close-ups (a dive, a tackle, a fall), the close-ups' state animator (any drop of the hips to the ground), Kickball's field cameras (a dive), Grid Iron's (a tackle, a dive, a pile) and Prize Packing (a slam, a takedown). | Auto · Lab |
| AN-47 | **The back is alive and the run leans.** Every run on the rig leans with its pace (jog 16°, run 25°, sprint 33° of the trunk, against 10, 14 and 17), the spine curls over each landing and opens out of each push, the chest and the hips counter-twist against the arms and the head is carried with the lean more than held level (`gaits.js EXAGGERATE`); on top, a runner going faster leans further (weight.js §2b: up to 28° at a sprint, by the pace, less for a big man), in Grid Iron, Kickball's field cameras and every close-up. | Auto |
| AN-48 | **Classics and highlights are drawn, not blown up.** A classic and the slowed half of a highlight are the play drawn again through the sport's replay cameras, the athletes close and whole doing the action: never the broadcast's picture blown up (docs/HIGHLIGHTS.md HL-14). A classic at speed runs the whole action, from just before it (the kick, the snap, the move) to just after it lands, up to 7 s; its slowed half is the same play from the other angle (Globall: the next camera round the goal or the touchline nearer the ball; Kickball: the other side of the field, a home run's next camera; Grid Iron: the chase camera at speed, the sideline at the field's level slowed, a kick from behind the kicker then the returner's camera), so a play is seen more than one way. Where the replay cameras have nothing of the play (a net camera on the rim) the match's own camera, whole. The races too, in their broadcasts' own replay cameras on the moment's car or runner: FastCar's chase camera at speed, the side camera slowed; Beast Racing alongside the runner then the tight pan, and at the wire head on down the stretch then the camera on the line. | Auto · Lab |

`node tools/classic-shots.mjs <sport> out.png [seed] [plays]` draws a league game's best plays as classics, frames
through each, on one sheet.


## Grid Iron audited frame by frame (24 December 2026)

The owner: at 24 frames a second, with smooth transitions, weight and the principles, no single frame or snappy
action; more variety; cleaner cameras and clean moves inside a shot; anything that doesn't meet spec. The whole game
was drawn at 24 frames a second and every figure's pose and every camera's aim taken off as drawn (`DEBUG.tap` in the
channel's paint; `node tools/grid-audit.mjs [seed] [from] [to] [out.json]`), and counted against the specs: a joint
faster than a body moves it (animcheck's speeds), a pose key switched with no blend, a single-frame pose (A-B-A), a man
moved further than he can run or turned round in a frame, a pose frozen while he moves, the ball jumping; a camera
inside one shot jumping, starting or stopping with no easing, reversing. What was found, by how much it was seen, and
what was done:

| ID | Found | Done |
| --- | --- | --- |
| AN-49a | **The bench flipped.** Every man on the sideline cheering hopped from stood to arms up in one frame about once a second (the most-counted fault: 16,700 frames in the first half); the cheerleaders, the band's bounce, a scorer's bench, the tunnel's line and a celebration's teammates the same. In the poses, the celebrations, the signals, the fair catch and the coach's whistle were two drawings flipped on the beat (AN-40). | The cheering's arms pumped slowly and its bounce on the beat, eased; out of and back into each man's own idle, not a stance he was never in. The two-drawing poses swung through the poses between (`swing()`, as Globall's and Kickball's are). |
| AN-49b | **Stood and going switched.** A man was drawn stood under about a yard a second and running over it, and faced the way he went: a man shuffling flicked between the two, and round, every frame or two (7,500 frames). Between plays, two men whose marks were close shoved each other off them, walking off and back, turning round each time; a man reversed on the spot. | Stood and going mixed by his pace (over the last fifth and the next sixth of a second), and his heading turned from how he faced stood to his way by the same; men at their marks not shoved; the walk back and up has momentum (he slows to his mark, and slows to a stop before going back the way he came); men out of the huddle turn from it to the field over half a second; the last of the way to the marks eased on. |
| AN-49c | **Turned round in a frame** (12,500 frames a half). A man stood facing the ball swung round as it flew past him; a defensive back out of his backpedal spun 180° in a frame; a man into contact squared up to his man in a frame; the passer flicked between facing up the field and his drop. | Facing the ball a beat behind it (where it has been over 0.3 s; his head on it this frame); the backpedal's hips opened over a few frames by how near he is to going too fast, too late or the wrong way; into contact over a fifth of a second; the drop by how fast he goes back. |
| AN-49d | **The passer's steps.** In the pocket his steps were put in at a speed threshold and his stride's phase jumped when its length changed; stood, he was drawn mid-stride. | The steps eased in by his pace, the phase his own ground covered. |
| AN-49e | **The ball jumped.** On a sack it went from the passer's hands to the rusher's (the sack's record has the passer as `by`, a tackle's has him as `of`), and the rusher went down as the man tackled; a punt's hang was 3 s where the engine has it caught at 4.2 s after the snap, so it came down 17 yards in a frame; a fair catch was in his hands a twentieth early. | The sack read the right way round; the punt comes down when it is caught. |
| AN-49f | **Loops with a seam.** The kicker warming up into the net slid back on the kick and was put back on his mark in a frame every 2.2 s. The tunnel's run-out eased a man over 26 yards in two seconds. | The warm-up a loop with no seam (the kick, the follow-through let down, the walk back turned away, round again); the run-out at a run's pace, his stride by it. |

The whole game, before and after (frames of a figure, both halves, seed 101; `tools/grid-audit.mjs`):

| Fault | Before | After |
| --- | --- | --- |
| a joint faster than a body moves it | 74,457 | 16,995 |
| a pose key switched with no blend | 56,217 | 10,424 |
| turned more than 40° in a frame | 28,564 | 6,238 |
| a single-frame pose (A-B-A) | 3,301 | 1,602 |
| moved further than a man runs in a frame | 4,717 | 3,211 (most of it the side's run out of the tunnel, since fixed) |
| a pose frozen while he moves | 1,509 | 265 |
| a camera jumping inside a shot | 187 | 14 |
| a camera starting or stopping with no easing | 557 | 94 |
| a main camera's reversals a minute | 1.9 | 1.1 |

**AN-49g Nobody turns faster than a body can** (AN-5). Each man's facing is worked out again, without drawing, on a
grid of twelfths of a second over the last 0.6 s (remembered per scene, so a frame works out about one new moment),
and his facing is carried along it turned no faster than 480° a second toward where each moment would have him face:
a flip in what he faces (a ball flying over him, contact starting, a man setting off the other way) becomes a turn of
a third of a second or more. Not held to it: a man lying on the grass, and the carrier's spin (a turn the move itself
times). Frame time in Node over a busy minute: 23.3 → 24.6 ms median, 45.7 → 48.5 ms at the 95th in 100.

**AN-49h Stood and going by a window, not an instant.** His pace for the mix of stood and going is taken over the
last fifth and the next sixth of a second (the engine's tracks stop a man dead in a tenth), and a blend out of that mix
into another move starts from the mix he was drawn in. The side's run out of the tunnel at a run's pace with its
strides (it went at 24 yards a second, legs still).

Left: what is left of the joints over their speed is mostly a man's head as he comes up out of his stance or is
stopped by the engine, and a slowed replay running past the play's end.
