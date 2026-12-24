# Broadcast polish: calm cameras, clean cuts, a station with a face, and Grid Iron brought up to the rest

The sports on the Book's TV now move well (docs/ANIMATION.md) and vary (docs/VARIETY.md). What lets the broadcasts down
now is how they are shot and cut, and the station around them:

1. **The cameras are too lively.** The main cameras chase the ball, so a pass back and forth swings the whole picture
   back and forth, for no reason a viewer can see.
2. **Stoppages stay on one shot.** A timeout is the huddle and nothing else; a break between quarters, innings, rounds or
   under a caution is one picture held. A real broadcast cuts away: the crowd, the stadium, the other bench, the coach,
   the mascot and cheerleaders, the teams from other angles.
3. **The cut timing is uneven** across the live game, the replays, the highlights and the classic footage: some shots
   are too short to read, some cuts land on the moment that matters, and transitions differ from show to show.
4. **The station has no face.** Paradise Sports is white letters on black. Its studio set is a wall of 28 little
   screens of bar graphs, tickers and scan lines, so nothing on it tells you which segment you are watching.
5. **Grid Iron** plays and broadcasts, but its players borrow Globall's soccer poses throughout. It has no stance,
   snap, throw, catch or tackle of its own.

Same checks as the other docs: **Auto** (`npm test`), **Report**, **Lab** (`tv.html`), **Game**. Same TV, same 160×120
picture, same six tones. Same rule: everything a function of the seed and the moment. None of this changes a result.

## Stage C — Cameras that hold

| ID | Requirement | Check |
| --- | --- | --- |
| CC-1 | **A dead zone.** A following camera holds still while the play stays inside the middle of its frame (about the middle 40% across). It moves only to keep the play framed, never to centre it. | Auto · Lab |
| CC-2 | **Damped, never chasing.** When it moves, it eases into the move and out of it, by where the play has been over the last second or two, not where the ball is this frame. A pass back and forth inside the dead zone moves it not at all; a long ball moves it once, smoothly. | Auto · Lab |
| CC-3 | **No needless reversals.** A main camera does not change direction twice within two seconds unless play itself has gone well past the dead zone both ways. Measured: reversals a minute, and the camera's travel against the ball's. | Auto |
| CC-4 | **Every following camera.** Globall's broadcast camera and its field cameras, Kickball's, DribbleHoops', Grid Iron's main camera, FastCar's and Beast Racing's panning cameras, the replay cameras. Close-ups lock off or move with their subject only. | Auto · Lab |

### As built (Stage C)

- **The follow** (`js/ui/follow.js`): `followTrack(where play is, from, to, options)` works a camera's aim out once per
  broadcast at tenth-second steps (a dead zone, then an eased move that slows to stop on its mark, never faster than
  its top speed), so it remembers where it was and still draws the same picture for any moment. A gap in play or a jump
  to somewhere else is a cut: the camera starts on the play, it never sweeps across. `liveliness()` counts its
  direction changes a minute and its travel against play's.
- **Globall**: the stadium camera on the follow (dead zone 9 m either side of the middle). Seed 3: direction changes
  12.3 → 4.6 a minute, travel halved; the field cameras aim at where the ball has been over the last 0.4 s.
- **DribbleHoops**: the court camera on the follow (11 ft). Direction changes about 50 → 5 a minute.
- **Grid Iron**: the main camera on the follow along and across the field (4 yd: its shot is tight). 24 → 11 a minute.
- **Kickball**: the replay cameras aim at where the ball has been over the last 0.4 s, not where it is this frame.
- **FastCar and Beast Racing**: their panning cameras turn with the front of the field, which only goes one way;
  checked, left as they are.
- **Test** (`tests/broadcast.mjs`): a ball worked to and fro inside the dead zone moves the camera not at all; a run
  one way moves it one way only; after a cut it is on the play at once; each main camera under its limit of direction
  changes a minute, and Globall's never loses the ball from the shot.

## Stage E — Editing: cutaways and clean cuts

| ID | Requirement | Check |
| --- | --- | --- |
| ED-1 | **Cut away at every stoppage.** A timeout, a break between quarters, halves, innings or rounds, an injury, a caution, a review: the huddle or the corner is one of the shots, cut with others from the bank: the crowd (its home end, its away end), the stadium wide, the other side's bench or corner, a coach, the mascot and cheerleaders, the scoreboard, a player close up. Each sport's bank below. | Auto (every stoppage over 4 s has at least two different shots) · Lab |
| ED-2 | **Shots long enough to read.** No shot under 1.5 s except an action cut inside a play (a replay's second angle, a goal's reaction), and none over 8 s at a stoppage without a cut. | Auto |
| ED-3 | **Cuts land between moments.** Never within a third of a second before a kick, shot, snap, catch or finish; on a replay, the cut to the second angle comes after the moment, not on it. | Auto |
| ED-4 | **One house style.** Live to replay and back, into and out of highlights and classic footage, into and out of a break: each with the station's own transition (BR-2), the same everywhere. Bugs, bars and replay marks in the same places on every sport. | Lab |
| ED-5 | **Seen from different perspectives.** At a stoppage the teams are shown from more than one camera (the huddle close, the bench from across, the players from behind the bench), not one angle held. | Lab |

Per sport, the cutaway bank:

- **DribbleHoops**: the huddle (as now), the other bench, the coach, the cheerleaders on the floor and the mascot (VD-5),
  the home crowd, the arena wide from the rafters, the scoreboard.
- **Globall**: the players at the touchline taking water, the manager in the technical area, each end's fans, the
  stadium wide, the substitutes warming up; at half time the tunnel.
- **Kickball**: between innings the fielders running off and on, the dugouts, the crowd, the park wide, the scoreboard.
- **Prize Packing**: between rounds the corners (as now), the other corner, the ring announcer, the house, the hall wide.
- **Grid Iron**: timeouts and quarter breaks: the huddle, the sideline, the play caller, the crowd, the cheerleaders,
  the stadium wide, the band; injuries: the trainers out (as now) and the players kneeling.
- **FastCar**: a caution: the wreck, the safety car, the pits, the crowd, the track wide; **Beast Racing**: before the
  off, the stands, the paddock, the tote board.

### As built (Stage E, so far)

- **The plan** (`js/ui/cutaway.js`): `stopPlan(length, bank, seed)` cuts a stoppage into shots from the sport's bank:
  the bank's first shot first (the huddle, the corner, the whistle), the rest in an order of the seed's, none twice,
  each between 1.6 and 3.4 s and a little uneven, as an editor's are. `shotIn(plan, s)` says which shot is up.
- **DribbleHoops** (timeouts 7.5 s, the other side's huddle 5 s, breaks between quarters 7 s): the huddle, the dance
  team on the floor (six, in the home side's colours, a routine in unison with a ripple down the line), the other
  bench, the crowd behind a basket, the huddle from behind its bench, the mascot close, the arena from the rafters.
- **Globall** (half time 9 s): the whistle on the stadium camera, each end's fans from the penalty spot looking up
  past the goal, the players into the tunnel.
- **Kickball** (a change of sides 7 s): the sides changing over, the dugout they come in to, the stand behind the
  plate, the other dugout.
- **Prize Packing** (between rounds 8.5–10.5 s): the hall wide as they walk back, each corner close on its chair, the house.
- **Grid Iron** (a timeout 7 s, the two-minute warning 6 s): the side's play caller, its huddle, the stand over the
  sideline (pulled back from a screenful of heads), the other play caller, the other side's huddle.
- **Beast Racing** (before the off): the field cantering away to the gate, the grandstand down the stretch, the tote board.
- **FastCar**: checked: its director already holds every shot 2–12 s, and a caution goes from the wreck to its
  replay and into a break.
- **ED-2**: Grid Iron's huddle and play-caller shots between plays were 1.2 s; now 1.6 s.
- **Tests** (`tests/broadcast.mjs`): every plan from its bank, none repeated, none under 1.5 s; every sport's
  stoppages over 4 s cut as two shots or more, the first two different pictures; no shot under 1.5 s in DribbleHoops
  and Kickball, nor between plays in Grid Iron.
- **ED-3** measured: in DribbleHoops no cut lands on a shot or a free throw; Grid Iron's field goals and punts come
  after a line-up beat already on the kicking camera; a cut to Kickball's roll camera comes with the roller's windup
  still to go before the kick. ED-4: the stinger, below.

### Grid Iron, audited (24 December 2026)

The whole game drawn at 24 frames a second and every camera's aim taken off as drawn (`tools/grid-audit.mjs`, with
docs/ANIMATION.md AN-49). Against CC-1 to CC-4 and ED-1 to ED-5:

- **A cut swept (CC-2).** The main camera's follow is worked out at tenths; a cut between two tenths was eased across
  the tenth, so the camera swung toward where the next shot is in the frames before the cut (2 to 4 yards a frame).
  Now it holds to the moment play is somewhere else and is there from then (`js/ui/follow.js`). A kickoff's line-up
  had the same jump two frames into the shot.
- **The replay cameras jerked (CC-2).** The end zone's camera on a replay and the field-level camera on a slowed
  moment were on the ball this frame, so they jumped and jerked at every tenth of the engine's record, most of all
  slowed. Both now aim at where the ball has been over the last 0.4 to 0.5 s, as the chase camera does.
- **Held too long at a stoppage (ED-2, ED-5).** Between plays the main camera held the walk back up to 9 s, and the
  walk up and the wait at the line together up to 27 s (60 holds over 8 s a game); the change of units for a punt or
  a field goal was one coach for up to 14 s. Now:
  - the walk back is wide for 3.4 to 4.6 s, then the men at the spot from the field's level or the quarterback close
    on his way back, then wide again;
  - a long wait at the line is wide for its first seconds, then the quarterback over his shoulder from behind (the
    line and the defence he reads in front of him), then wide, then the end zone's camera behind the offence on a
    long one, and wide again at least 3 s before the snap, so the snap is always seen whole on the main camera;
  - with no huddle, the walk up is the quarterback close;
  - the change of units is cut as the caller who sent them on, the stand and the other caller.
  Main-camera holds over 8 s between plays: 60 a game to 7, the longest 8.8 s (a walk up and a short wait at the line
  with no room for a cut 1.5 s long and the snap still 3 s off); no single shot over 8 s at a stoppage.
- The new angles (`liveAngle` in the channel): 'low' the sideline at the field's level on the spot; 'qb' the
  quarterback close. Each holds still or eases with its man.

## Stage B — The station's brand

| ID | Requirement | Check |
| --- | --- | --- |
| BR-1 | **A logo of its own.** Paradise Sports gets an emblem and wordmark in the House's brand style (`js/content/brands.js`, `ui/brand.js`), drawn at the TV's size in the six tones. Used on the bug, the title cards, the studio set, the desk front. | Lab |
| BR-2 | **Idents and stingers.** An opening ident for each show (the emblem built up, a sweep of light), a stinger into and out of every replay (the emblem wiping across), a bumper into and out of every break ("Paradise Sports … back after this"). Short: an ident 2–3 s, a stinger under a second. | Auto (each used where it should be) · Lab |
| BR-3 | **The station's own spots in the breaks.** Among the House's commercials, promos of Paradise Sports itself: what is on next (the sport, the two sides close up, the time), the Sports Book (bet the match), a sport's own trailer cut from its best footage. | Lab |
| BR-4 | **One family of titles.** Every card (pre-game, final, stats, player of the game, today's results, legacy) in one layout family with the emblem, not plain text on black. | Lab |

## Stage S — The studio set

| ID | Requirement | Check |
| --- | --- | --- |
| SS-1 | **A few screens, composed.** The wall of 28 small screens goes. In its place a few large screens set into the wall with the logo lit between them: one main screen behind the desk, a pair either side at most. Framed by the shot: the two-shot, a single on whoever is talking, over a shoulder to the main screen. | Lab |
| SS-2 | **Screens show what the segment is about, not graphs.** No bars, scan lines or tickers. The screens show the station's logo, the sport's emblem, and close-ups of the athletes the segment is about: the two sides' stars before a match, the scorer or winner after, the player of the game for that card, each match's star for the day's results. | Lab |
| SS-3 | **You can tell the segment from the set.** Without reading the bar: a different arrangement of what is on the screens for the preview, the result, the stats, the player of the game, the highlights intro, the legacy, the round-up. | Lab |
| SS-4 | **Lit as a set.** The screens light the desk and the anchors a tone up on their side; the logo glows; the floor takes the screens' reflection. Still, no flicker. | Lab |

### As built (Stages B and S)

- **The logo** (`js/ui/station.js`): an emblem of a sun going down into the sea, cut by two bands, its reflection
  broken on the water and shimmering slowly, a ball's path circling it; the wordmark PARADISE lit with SPORTS spaced
  under it between two rules. Drawn straight in the TV's pixels, so it is the same on the TV and in a headless check;
  three lockups (small, mid, big).
- **The studio set**: the 28 little screens of bars, scans and tickers are gone. A panelled wall with a cove of light,
  the main screen behind the desk, and one screen either side showing who the segment is about close up, named under
  it: before a match each side's star (its key player this season, or its striker or playmaker before a season has
  any); after it the player of the game and the other side's best; while one player is talked about, them alone.
  Without anyone to show, the station's emblem. Cards over the wall keep its screens dark. The logo is set into the
  desk front. Nothing on the wall runs or flickers; the emblem's reflection shimmers and the faces breathe.
- **Idents, stingers, bumpers**: the post-game show opens on the ident (2.5 s: the sun rising, the bands cutting, the
  ring sweeping round, the words wiped on, a sweep of light). Every cut into and out of a replay in DribbleHoops,
  Globall, Kickball and Grid Iron has the stinger (0.8 s: a dark panel with lit edges sweeps in, the cut lands under
  it, it sweeps on out, the emblem riding in it). Every break opens on the bumper.
- **Promos**: about one break in two, the middle spot is the station's own: the Sports Book, or what is on.
- **Cards**: every match card carries the logo in a band across its top; the highlights' title cards the logo over
  the title.
- **Since**: the stinger in Prize Packing (a round's moments again), FastCar (a pass or a crash again) and Beast
  Racing (the stretch and the wire again, an inquiry: the dissolve gives way to it there); a sport's own trailer
  among the promos (Globall, Kickball, DribbleHoops or Grid Iron: its round-up's clips cut every 1.6 s, clean and
  letterboxed, its name slammed over them).

## Stage G — Grid Iron to the same polish

Everything docs/ANIMATION.md and docs/VARIETY.md did for the other sports, for Grid Iron:

| ID | Requirement | Check |
| --- | --- | --- |
| GA-1 | **Its own moves, from reference.** Studied from slow-motion footage, as the others were: the three-point and two-point stance, the snap, the quarterback's drop (three and five step), the throw, the handoff and the fake, the catch (by height and over the shoulder), the run with the ball tucked, the stiff arm, the juke and the spin, blocks (pass set, drive block), tackles (form, wrap, dive, gang), the kick and the punt, the hold, the long snap, the huddle break, the celebrations, the referees' signals. | Lab |
| GA-2 | **More frames.** At 24 frames a second, every pose change blended (the shared animator), no flips. | Auto · Lab |
| GA-3 | **Variety.** Banks of ways for each repeated move, manners per player (a showy receiver, a calm quarterback), never the same way twice running. | Auto (spread) |
| GA-4 | **Fit.** The catch to the ball's real point; tackles to the carrier's body; throws by distance (a flick to a heave); blocks meeting the man; kicks met where the ball is held. | Auto · Lab |
| GA-5 | **Fatigue, eyes, loose parts.** Tired late in a drive and the game; heads on the ball or the man; towels, jersey tails. | Lab |
| GA-6 | **The edges.** The chain crew, cheerleaders, the band, photographers, the sideline (EX-4). | Lab |

### As built (Stage G, begun)

- **GA-1 its own moves** (`GP` in `js/ui/channels/gridiron.js`): the three-point stance, the two-point stance, the
  quarterback under centre, the throw in three (cocked, released, followed through, timed by how far into the throw
  he is), the pass set (on a passing play's offensive line) and the drive block, the wrap tackle before the dive,
  hands on the knees in the huddle, the punt, arms up for a score, the holder on a knee; the carrier's tuck and his
  stiff arm when the engine has him throw one. Who gets which by his place on the play (lineman, quarterback, back),
  before or after the snap, pass or run.
- **GA-2**: every change of move eased over 0.14 s (the move a moment ago found by halving the time between).
- **GA-5**: eyes on the ball, every head turned to it.
- **GA-6**: the chain crew (the box and the two rods at the line to gain, poles up) and the home side's cheerleaders.
- **Since**: the catch reaches both hands to the ball's real point (GA-4); throws by distance, a flick to the whole
  arm back (GA-4); tackles of three ways, wrapped, a shoulder through, a dive at the legs (GA-3); a scorer's own
  celebration, arms up, the spike, a finger to the sky, a flex (GA-3); the officials' signals, touchdown and first
  down (GA-1); hands on the hips between snaps more and more as the quarters go (GA-5); photographers along the end
  lines (GA-6).
- **Then**: the home side's band, three ranks behind one end zone, horns up and swaying on the beat (GA-6); the
  quarterback's and the linemen's towels tucked in at the waist, trailing as they move, seen on the close cameras
  (GA-5).

## Review pass fixes (the full-pass findings, A- and per sport)

The findings are in the review doc ("Full pass: every shot"). What each is now, and how it is checked.

| # | Requirement | As built | Checked by |
|---|---|---|---|
| A-2 | **Every shot shows what it is framed on**, from its first moment to its last: the ball, the player, the goal, the fans. No lead-in or tail on an empty frame. | Targets are noted where they are drawn; `js/ui/targets.js` probes a camera before it is used. DribbleHoops' replays end as the ball drops through (k 0.85), and the rim camera is used only with the ball in it. Globall's miss from behind the net is held only until the ball has gone past. Grid Iron's end-zone replay is on a long lens. Kickball's field and Grid Iron's tunnel and whistle beats have their players in them. | `tests/broadcast.mjs` A-2: in every team sport no shot goes more than half a second without its target. Review with `tools/shot-review.mjs`. |
| A-3 | **No desk or full card over the live picture**, and no score bug or LIVE over them. | Globall's goals end live, the sides walking back for the kickoff. The desk is at half time and full time in the studio, with the numbers. DribbleHoops' and Grid Iron's half time are in the studio. Kickball's booth comes back from the break every third change of sides and after a dinger. FastCar's desk has its own line, with no running order. | `tests/globall.mjs` GB-3/12; `tests/kickball.mjs` KB-21 |
| A-4 | **No cut words.** | `js/ui/fitwords.js`: whole words, the abbreviations a graphic uses, a side's nickname. Captions and titles wrap onto two lines at a word. FastCar's and Beast Racing's play-by-play is a **ticker with a buffer** (`js/ui/crawl.js`): the calls queue, each comes on whole at the lane's right-hand end once the one before is a gap clear of it (a dot between), and crawls off the left, clipped by its lane and nothing else; a small call that would wait more than eight seconds is dropped as stale, a big one (a crash, a caution, the white flag, the win) never. The old ticker ran one line round from wherever the clock put it, so a call came on mid-word and the next replaced it mid-crawl (B3). | `tests/broadcast.mjs` A-4: every string drawn in a Grid Iron and a Globall broadcast is whole words; the ticker's queue, gaps, drops and clipping |
| A-6 | **Cutaways not identical.** | Grid Iron's play caller in three framings, either sideline. The huddle is low from behind, from above, or from its other side, easing round. | review sheet |
| A-7 | **No clones.** | DribbleHoops' and Grid Iron's winners each celebrate their own way and pace. Kickball's dugout after a dinger is a mix of cheers, yeses and claps, each on its own variant. | review sheet |
| A-8 | **Captions on every play, not held.** | Grid Iron's result comes up as the play ends and stays four seconds over the pile, on every snap (it was on during the play and gone before the tackle). Prize Packing's call is up five seconds. | `tests/broadcast.mjs` A-8: Grid Iron's result is on screen at the end of every snap, never ahead of it |
| A-9 | **No camera on nothing.** | Crowd cutaways are the fans close in the front row (DribbleHoops' timeouts, Kickball's stand). Globall's half-time end stand is framed on the fans. Beast Racing's loading stands back from the stalls, out of the bars, cut to and not flown through the gate. | review sheet |
| A-10 | **One portrait per player, the same everywhere.** | `js/ui/portrait.js`: the player's own body, kit and round head (one of the twelve). It is used by the player of the game, the pregame, the warm-up box, the studio screens and DribbleHoops' introductions. | `tests/bookshow.mjs` |
| A-11 | **Every shot has an intent**, so its purpose can be judged when reviewing. | `js/ui/intents.js`: each camera's and each graphic's purpose and its targets. Channels note the shot they draw. `node tools/shot-review.mjs <sport> [seed] [step] [out.png]` prints each shot with its intent, its frames on target and its longest miss, and writes a captioned contact sheet. | `tests/broadcast.mjs` A-11: every frame's shot is noted and in the table |
| A-12 | **The crowd is fixed to its seats, not to the picture.** A pan moves the crowd with the stand, and its size goes with the distance, never at random. | Every sport's stand far off was a speckle hashed from the pixel on the screen, so it stayed put while the stadium panned under it. Now the far crowd is blocks of seats in the world (one seat's tone for each, the block as wide as a pixel spans there, rounded to a power of two so it holds still between steps of zoom). Beast Racing's stands and rail crowd were the same speckle; they are now drawn as every sport's crowd is, on the stand's own plane (`planeFill` in `js/ui/pix3d.js`). | `tests/broadcast.mjs`: what a stand shows at a spot in the world is the same wherever on the screen it is drawn |
| D3 | **DribbleHoops' bug in a fixed order.** | Visitors on the left, home on the right, all game. | `tests/dribblehoops.mjs` DB-21 |
| A-13 | **No graphic over what the picture is about**: a player, a runner, a car, the ball, a goal or rim, a close-up's head. The graphics stay put, as a network's do; the cameras frame round them. | `tools/ui-cover.mjs` draws every moment as it went out and clean; where they differ is the interface, and every key thing the channel notes is checked for it. `js/ui/compose.js` pitches a camera just enough to bring anyone out from under the bands (never at the cost of anyone in the picture): DribbleHoops, FastCar, Grid Iron's main and huddle cameras (the bench and the band are not in play). Kickball's box is top left, its call beside it (the bottom corners are the plate, the on-deck circle and the coaches' boxes). Globall's call goes under the bug in the shots framed low (the penalty, the kick-off, the close cameras). Beast Racing's map is smaller and lower, and gone after the wire; FastCar's bug is one row in the race, its running order three a page, and none over the blimp. | `tests/broadcast.mjs` A-13: at most 0.5% of key things covered in the team sports and Prize Packing, 1% in Beast Racing, 3% in FastCar (cars coming in at a picture's edge) |
| A-6 | **The desk's framings.** | The two-shot; a single on whoever is talking, the anchor drawn at that size (not the picture blown up), cut as the talk passes; over the shoulder onto the big screen. One a segment. | `tests/broadcast.mjs` A-6 |
| GB-4b | **Grid Iron after every play.** | Worth it: again at speed, then its moment slowed from the field's level. Not: a recent play that was, again, or a cut away to the stand or the other sideline. | `tests/gridiron.mjs` GB-4b |
| P1–P5 | **Prize Packing.** | P1 the entrance: wide as they come out, then the camera with them, close, framed away from their card. P2 the referee always a step clear of the pair's reach (but down at the shoulders for a pin, or with the wrist for the raise). P3 the tap: framed on both faces and the tapping hand. P4 the stinger's panel banded, so it reads over the dark studio. P5 the arm raised close, the winner celebrating close, then the loser in his corner. | review sheet; `tools/ui-cover.mjs` |
| F1, F4 | **FastCar's cars.** | F1 a section camera keeps its place but turns and zooms with its car (about a sixth of the picture across, never wider than its whole stretch). F4 an onboard camera, a third of the follow shots: forward at a car just ahead, or (the leader) back at the one just behind; only with one close enough to show. | `tests/fastcar.mjs`; review sheet |
| B1, B3, B4, X-5 | **Beast Racing.** | B1 each parade card wiped on from its edge (its words never come on cut), the camera stood back until the runner is clear of the card (found once a kind, by drawing it). B3 the ticker (A-4). B4 the winner's circle framed whole, panning with them as they are led in. X-5 a big field's running order in two rows, every number boxed with a gap. | review sheet |
| G1, G2, G4–G7 | **Globall.** | G1 every goal kick, throw-in and free kick close up first, the clock stopped: the keeper putting it down, the thrower with it up, the taker over it and the wall (each his own way). G2 the sim's carrier-and-mark stalemates end after eight contests (the longest stretch without a cut was 139 s; now under 20 s). G4 the tackle seen from either side. G5 the booking (the card held up), offside (the assistant's flag) and the foul (the whistle, the man down), close. G6 the board's call at the bottom. G7 the full-time pile, not a ring, the wide 1.2 s. | `tests/globall.mjs` |

**From the review, nothing is left open** (4 December). Still to come with the animation process: the rig (the
skeleton the review asked for), which the desk's close singles will move onto.

## Order of work

1. **Stage C** first: the most seen thing, and it touches every sport.
2. **Stage E**: the cutaways at stoppages (DribbleHoops first, as asked), then cut timing across live, replays,
   highlights and classics.
3. **Stage S and B**: the studio set's screens, then the station's logo, idents, stingers and promos.
4. **Stage G**: Grid Iron, in the order the other sports went (reference, frames, variety, fit, extras).

## Interpretations to confirm

1. **The dead zone's size** (CC-1): the middle 40% across. Wider is calmer; narrower follows play more closely.
2. **How many screens** on the studio set (SS-1): one main and up to two either side, five at most.
3. **Station promos** (BR-3) take one of each break's three spots, about one break in two, the House's own brands the rest.
