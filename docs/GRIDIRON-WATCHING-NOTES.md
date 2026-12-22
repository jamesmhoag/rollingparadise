# Grid Iron — the owner's watching notes, 20–21 December (WN-1 … WN-14)

Status: **fixed or built (21 December): WN-1 … WN-8, WN-11, WN-13, and parts of WN-9 and WN-10; to come: WN-12, the rest of WN-9 and WN-10.** Each note is in the owner's words, with what the code
does today and what I'd do.

## Fixed (21 December)

**WN-5 Touchback after a turnover in the end zone.**
- *The note:* a ball picked off in the end zone, the man out the back: a touchback, and the same if he downs it in
  the end zone. It went to the 1.
- *The cause:* the return's spot was clamped to the 1 (gridiron.js, the turnover).
- *The fix:* a man downed in his own end zone, or out the back of it, after an interception or a fumble recovery, now
  gives his team a touchback at the 20.

**WN-13 Where the officials stand.**
- *The note:* the officials seem to stand in the middle of the play, on the offensive and defensive sides.
- *The cause:* the umpire stood 6 yards into the defence in the middle of the field, the pre-2010 spot.
- *The fix:* he's now in the offensive backfield across from the referee, as in the NFL since 2010. A side judge and
  a field judge stand downfield on the sidelines, making the NFL's crew of seven.
- *Not yet:* the NFL moves the umpire back to the defensive side in the last two minutes of each half and inside the 5.

## Built (21 December)

**WN-4 With the clock stopped, the snap waits for the offence.**
- *Before:* a team bleeding the clock still ran the play clock down when the game clock was stopped, and the snap
  was pulled forward only for a normal huddle.
- *Now:* once the offence is set and done at the line (its shifts, checks and motion), it snaps after a cadence of
  1–2 seconds, whatever its tempo. The snap now comes a median 3.5 seconds after the set.

**WN-6 The box score.** The game now also counts:
- solo and assisted tackles (every tackler in the pile)
- fumbles by the man who put it on the ground, and lost ones
- recoveries, and fumble-return and pick-six TDs
- sacks taken and their yards
- the longest pass, run, catch and field goal
- extra points tried
- punts' gross yards and those inside the 20

SportNet's game page (players) shows Grid Iron's own box score. Each board is a table of the men on it:

| Board | Columns |
|-|-|
| Passing | C/ATT, PCT, YDS, TD, INT, SCK, SYDS, LNG, RTG, QBR |
| Rushing | CAR, YDS, AVG, LNG, TD |
| Receiving | REC, TGT, YDS, AVG, LNG, TD |
| Defence | TOT, SOLO, AST, TFL, SCK, PRS, QBH, PD, INT, TD |
| Fumbles | FUM, LOST, FF, REC, TD |
| Kicking | XP, FG, LNG, PTS |
| Punting | NO, YDS, AVG, NET, IN20 |

The season's passing leaders show RTG and QBR, there's a punting board, and a season's longest is its longest, not a
sum. The rating is the NFL's passer rating. QBR is ours, built as ESPN's is on the passer's EPA a play (WN-7):
- **50** is the league's own average passer (+0.37 a play)
- **75** is a game's spread better

**WN-7 EPA.**
- **The model:** expected points are fitted from 240 of the league's games (28,267 plays, `tools/grid-ep.mjs` into
  `content/gridep.js`). For each down, a smooth fit in the spot and the distance. Examples: 1st & 10 on the own 25,
  1.20; at midfield, 2.68; on the other side's 20, 4.57. They run a little above the NFL's because this league scores
  more.
- **A play's EPA** (`sport/gridepa.js`) is the expected points it left less those it began from. A score counts as its
  points, with the try; the half's end counts as nothing; a play into a punt or a field goal ends at that fourth down.
- **Who gets it:** each play's EPA goes to the men in on it. On the offence: the passer, the target, the carrier, a
  blocker beaten. On the defence, the other way round: the tackler and those with him, the man in cover, the sacker,
  the rushers who got there, the hand on the ball, the interceptor.
- **The off-season's read** now runs on EPA, replacing OS-1r's stat sets:
  - a place's importance is how its men's EPA a game went with winning, across the league's teams over the last two
    seasons (one conference of one season was too few: the third A/B)
  - a team's wants are its gap to its winners there
  - a man's production on the board is his EPA a play against the men at his place

  The kicker's extra points no longer count a touchdown again.
- **On average:** a pass adds +0.32 here and a run +0.01, so passing is worth far more than running in this league.

**WN-7b WPA beside EPA (the owner's follow-up, 21 December).**
- *The note:* a run's value in points (EPA) is real, but its value to the defence, and to winning, shifts with the
  situation and the score. Teams want to win games and control the clock, not only to score.
- *The league's own answer:* 60 games, every run and pass (WPA: the change in the offence's chance of winning).

  | Play · situation | Plays | EPA a play | WPA a play |
  |-|-|-|-|
  | Pass · rest of game | 2,955 | +0.57 | +0.83% |
  | Run · rest of game | 2,994 | +0.23 | +0.07% |
  | Pass · last 8 min, ahead | 160 | +0.22 | −0.13% |
  | Run · last 8 min, ahead | 251 | +0.06 | +0.02% |
  | Pass · last 8 min, behind | 428 | −0.02 | +0.03% |
  | Run · last 8 min, behind | 103 | +0.08 | −0.12% |

  Ahead late, passes gain points but cost wins; runs add a little. Behind late, runs cost wins. The late rows are
  small samples.
- *Built:*
  - **Every man's WPA.** Each snap's WPA goes to the men in on it, as EPA does (the offence's for, the defence's
    against). It is kept in the season's lines (`wpa`, in thousandths).
  - **The off-season read uses both.** A place's importance is the average of how its EPA a game and its WPA a game
    went with winning. A team's gap to its winners, and a man's production on the board (his EPA and his WPA a play,
    each against the men at his place), are averaged the same way. A season kept before WPA reads by EPA alone.
- *How the two read the places* (one simulated season, 24 teams, correlation of a place's per-game value with win %;
  the schedule was uneven, 7 or 21 games a team, so it is noisy):

  | Place | EPA r | WPA r |
  |-|-|-|
  | CB | 0.60 | 0.73 |
  | RB | 0.53 | 0.51 |
  | QB | 0.38 | 0.37 |
  | DT | 0.19 | 0.36 |
  | MLB | 0.10 | 0.31 |
  | FS | 0.11 | 0.30 |
  | TE | 0.20 | 0.28 |
  | DE | 0.27 | 0.19 |
  | OLB | 0.16 | 0.24 |
  | WR | 0.19 | 0.22 |
  | SS | 0.11 | 0.17 |
  | OL | 0.14 | 0.16 |
  | NT | 0.02 | 0.15 |
  | FB | −0.16 | −0.16 |

  By wins, the middle of the defence (DT, MLB, FS) counts about twice what it does by points: stops that hold a lead
  or get the ball back late are worth more in wins than in points.
- *Sources:* nflWAR (Yurko, Ventura, Horowitz, 2018) credits players with both EPA and WPA; win probability added as
  nflfastR computes it.
- *Still to come (not built):* play calling that weighs WPA late in a game.

**WN-3 A replay covers the whole play.** The instant replay now runs from the snap through the end of the play. It
used to start just before the throw or the handoff, under an earlier rule against showing the wait at the line. Only
a very long play, a return back and forth past 14 seconds, starts later, and never past its biggest moment. The
slowed look at the biggest moment is unchanged.

**WN-10 (part) A full replay opens on the whole offence.** The replays' chase camera opened 11 yards behind the ball
and 6 up. The bottom of its picture met the ground about 2½ yards behind the ball, so the passer and the backs were
out of it. It now opens about 20 yards back and 10 up, with the backfield and the line in the picture. It holds that
until the throw or the handoff, then eases into the chase over a second. *Still to do:* choosing the angle of a full
replay (all-22, broadcast, offence, defence, home and away sideline close-ups).

**WN-11 The linemen square to their blocks.** By default a man faced the ball, then where he was moving, then the
man he was engaged with. On a pass the ball is behind the line, so a lineman in his set turned toward it, or along
the line he slid. Now a lineman blocking faces up the field, turned only a little toward his man. When he's out in
front on his way somewhere at speed, he faces his way.

**WN-9 (part) Text kept to its room.**
- SportNet's game header: each team's name now has the room between its mark and its score's own width, so it no
  longer runs into the score.
- Grid Iron's pregame card: its lines are fitted between the two teams' marks (cards take a room).

*Still to check:* the other stat pages, page by page.

**WN-1 The main camera framed as the networks frame it.**
- *Before:* 12.5 yards up and about 42 yards from the middle of the field, a wide lens. The yard lines converged
  hard, the stands filled the top of the picture, and much of it was empty field in front.
- *Now:* high in the press box (30 yards up, about 70 yards off the field's middle) with a long lens, about 35 yards
  of field across the picture.
  - The yard lines stay near parallel and the numbers are readable.
  - All 22 are in the picture, and the crowd is a strip at the top.
  - It stays nearer midfield and pans to the play (60% of the way), so away from midfield the yard lines slant as in
    the owner's screenshot.

**WN-2 The jarring moments.** Every live play of a game was drawn at 24 frames a second and the frames compared. 22
single frames changed 30–60% of the picture, against a play's usual 3–5%. Two causes:
- **Leading a pass.** When the ball was thrown, the aim leapt about 60% of the way to the catch point at once. The
  follow (ui/follow.js) took any leap over 6 yards in a tenth of a second for a cut and snapped to it: a hard cut in
  the middle of a play, the "frame skipped". The lead now eases in over half a second, and out again after the catch.
- **The framing round the graphics.** The nudges that keep the ball off the side edges and everyone clear of the
  graphics were found afresh every frame, so a man crossing in or out of what was counted moved the picture at once.
  Within a shot they now move no faster than an operator pans (9 yards a second).

After both, 7 frames are flagged. They're the play-by-play caption coming up, and the play ending into the touchdown,
not the camera.

**WN-8 Highlights: the full game only on your ticket; every game's full-game highlights by win probability.**
- *Win probability:* `tools/grid-wp.mjs` fits the chance that the side with the ball wins from 240 of the league's
  games (52,544 states). It is a logistic on its lead, its ball's expected points, home, and both of those over
  √(minutes left + 1). The result is `WP_FIT` in `content/gridep.js`, and kickoffs start at the 28 on average.
  - Calibration: in each tenth from 0 to 1, predicted against actual is within 0.025 (0.028 → 0.023 … 0.972 → 0.978).
  - Examples: 0-0 at the opening kickoff, home receiving 0.48; up 7 with 2 minutes left at your own 25 0.99; down 3
    with 1 minute left, 1st & 10 at their 30 0.54.
  - `gridepa.js`: `wpOf`, `statesOf`, and `wpaOf` (each play's home WP before and after it).
- *Full-game highlights (`sport/highlights.js` gridCutOf):*
  - Picks every play that swung the win probability 5 points or more: the biggest 18, within 5 minutes, in game
    order. The game winner is always in, and the 3 biggest are slowed.
  - A play that is already a highlight keeps its name. Any other is named by what it was: run, catch, field goal,
    punt, return, incomplete, kneel-down.
  - The plays are chosen when the game is played (`derive.js`).
  - The footage (about 3 MB a game) goes in the vault for the latest 40 games.
  - SportNet's highlights page offers it for every Grid Iron game, beside the top plays.
- *Full game:* the whole-game replay is offered only for a game you had a ticket on (`ev.ticket`), not for a
  stranger's ticket or a game you didn't pay for.
- *A bug it found:* a side kneeled on 2nd & 3 at the other side's 3 with 38 seconds left in the half. The "ahead,
  the clock can run out" kneel also fired at the end of the first half, anywhere on the field. It is now only for the
  end of the game. At the half, the remaining rule kneels only in your own half with under 25 seconds left.
- *Tests:*
  - The WP runs play to play, ending at the result.
  - The cut is in order, holds swings at the bar, and includes the winner.
  - No kneel ends the first half in the other side's half.

**WN-12 What's behind it.** Field goals and extra points are drawn from a scripted scene (`fgScene`), and punts and
kickoffs from another (`kickScene`) until the catch; only the return is the engine's. So their lines don't block and
rush as on a play. Making them real means the engine playing the kick's protection and rush, a larger piece of work;
proposed next.

## Proposed

**WN-1 The broadcast's framing and scale (the standard NFL look).**
- *The reference:* the owner's screenshot. A high sideline camera, about 35 yards of field across the frame, the line
  of scrimmage a little left of centre with the offence going right, every one of the 22 in the frame, the players
  small, the yard numbers readable.
- *What I'd do:* compare our main camera's height, field of view and lead with that frame at the snap, and match it.
  The camera follows the ball after the snap.

**WN-2 Jarring camera transitions.**
- *The note:* a frame seems skipped, or a cut in front of the camera, perhaps when the ball passes between players.
- *What I'd do:* record the camera's aim and target frame by frame through a game, and find the frames where it jumps
  rather than eases: likely a change of target at the handoff or the catch, or a cut between two cameras.

**WN-3 A replay covers the whole play.**
- *What I'd do:* the instant replay runs from before the snap to after the whistle, not a window round the key moment.

**WN-4 With the clock stopped, the snap waits for the offence.**
- *What I'd do:* the time between plays comes from the huddle, the walk up and the set at the line, not a set number
  of seconds. The play clock runs down meanwhile, as it does now with the clock running.

**WN-6 The box score in SportNet's game details.** The game is tracked play by play, so each man's line can be shown:
- **Passing:** completions/attempts, completion %, yards, TDs, interceptions, sacks and sack yards, a rating.
- **Rushing:** carries, yards, yards a carry, longest, TDs.
- **Receiving:** receptions, targets, yards, TDs, longest.
- **Defence:** total tackles, solo and assisted, tackles for loss, sacks, QB pressures, QB hits, passes defensed,
  interceptions and pick-sixes, fumble recoveries and their TDs.
- **Turnovers:** who fumbled, who forced it, who recovered it.
- **Kicking:** extra points made/attempted, field goals made/attempted, longest.
- **Punting:** punts, average distance, inside the 20.

Today a game keeps team lines and each man's line, but not assisted tackles, fumbles by the carrier, who recovered,
the longest, sack yards or punts inside the 20; those would be added. The rating would be the NFL's passer rating,
or ESPN's QBR, which is built on EPA (WN-7).

**WN-7 EPA (expected points added), and the value of a play.**
- **Expected points:** for each down, distance and yard line, the points the next score is worth on average to the
  side with the ball. It's fitted from the league's own plays, which the server plays thousands of a season.
- **A play's EPA:** the expected points after it minus before it. Offence (OEPA) and defence (DEPA) are its two sides.
- **Who gets it:**
  - each play's EPA is credited to the men on it: the passer, the target, the carrier, the blocker beaten, the
    defender who made the play
  - a player's value is his EPA over his plays
  - a position's importance is the EPA its men produce and allow
  - play calling can follow which calls gain EPA in which situations
- **What it replaces:** the season read's own definitions (a run stop is a run held to 2 yards, our stat sets for
  each role). EPA puts each play's worth in points on the scoreboard, from the league itself. It answers the owner's
  question: today's "quality" is our assumption; with EPA it's what the plays were worth.
- This would replace OS-1r/OS-2r's composites in the off-season's read (and fix the kicker's double count found in
  the third A/B).

**WN-8 Highlights.** (Built: see above.)
- *Full game:* only for a live game the player paid for.
- *Every other game:* its top plays, and a full-game highlights cut. That cut tells the game through its biggest
  plays: those that moved who would win the most, by win probability, a model alongside EPA.

**WN-9 Text that overlaps.**
- *The note:* scores and team names overwrite each other in SportNet's stat pages and the broadcasts' pregame stats,
  and the same in Grid Iron's pregame stats.
- *What I'd do:* every field gets a width, and text is fitted to it (shrunk to a floor, then cut short), checked by a
  test that measures each field.

**WN-10 The replay cameras.**
- *The note:* a full replay opens so close on the ball at the snap that the quarterback and the back are out of the
  frame (this is in the full replays, not the live broadcast).
- *What I'd do:* a full replay opens from behind the offence with all of it in view.
- *Angles the owner can choose for a full replay:* all-22, broadcast, offence, defence, home sideline close-up, away
  sideline close-up.

**WN-11 The line's facing in the close-up from behind.**
- *The note:* the linemen turn near sideways to the camera, when they'd face forward to block.
- *What I'd do:* find where a blocker's facing comes from (his move, or the man he's engaged with) and keep him square
  to his block.

**WN-12 The lines on a field goal and a punt.**
- *The note:* they look completely different, as if faked.
- *What I'd do:* check whether kicks are drawn from a simpler path than the play's blocks. If so, play the kick's
  protection and rush through the same blocks as any play.

**WN-14 The site's 503.** It was a passing GitHub Pages error. The site loaded normally on 21 December.

## Questions

1. **Order:** I'd take the game's rules and stats first (WN-4, WN-6), then EPA (WN-7, which WN-8's cut and the
   off-season's read build on), then the broadcast and replays (WN-1, WN-2, WN-3, WN-10, WN-11, WN-12), then text
   fitting (WN-9).
2. **WN-6's rating:** the NFL's passer rating, ESPN's QBR from EPA, or both?
3. **SportNet** has been the other session's. Should this session take its box score and text fitting?
