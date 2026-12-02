# Prize Packing: every state and outcome

A shared list of what the match can show, so a correction can name the exact thing: quote its **ID** ("S-12: the
head should…", "O-34: roll the other way"). **A** is the attacker, **D** the defender. Calls are the play-by-play line
under the score. Pictures of every pose, labelled with these IDs: `docs/packing-states/*.png`. Built from
`js/sport/packing.js` (the rules and the broadcast) and `js/ui/channels/packing.js` (the drawing); when either changes, this
list changes with it.

## 1. The broadcast, beat by beat

| ID | Beat | Seen | Call |
| --- | --- | --- | --- |
| B-01 | Commercial break (`ad`) | A card, then three of the House's ads. From the bet, before the match, and after each round's segment. | — |
| B-02 | Introduction (`pre`) | Both packers sat relaxed in their chairs by their water bottles; the title card between the chairs (names, animals, records, streaks). | Match starts shortly / both records |
| B-03 | Close-up of each packer (`intro`) | A close camera on one packer in their chair, then the other, big on one side; their card on the other: name, animal, record and streak, height and weight. | Match starts shortly |
| B-04 | Walk out (`walk`) | Up off the chairs and out to the middle. | — |
| B-05 | Handshake (`shake`) | Standing, shaking hands. | — |
| B-06 | Back off (`ready`) | Back off into the crouch apart (S-02); the referee starts them. | — |
| B-07 | Close in (`engage`) | A step or two in, hand fighting (S-01). | — |
| B-08 | The shoot, wriggled (`idle`) | Held in the pose they are in (stance, a grip, a hold) for a varied time; a hold is watched from closer. | — |
| B-09 | The move (`move`) | The outcome (section 4), animated. | The outcome's call |
| B-10 | After it (`react`) | Points signalled by the referee; after a break, both settle into the crouch apart. | — |
| B-11 | The bell (`bell`) | In control as the round runs out: they stand up. | {A} rides it out to the bell |
| B-12 | To the chairs (`corner`) | Each walks back to their own chair facing the way they walk, then turns and sits. | Round {n} |
| B-13 | Round stats (`roundstats`) | A close camera on both packers in their chairs, either side of the round's stats: points, takedowns, holds, escapes, the match score, who won the round. | Round {n} |
| B-14 | The desk on the round (`rounddesk`) | The two announcers at the studio desk, the round and its winner on the screen behind them; their word on the round, then on where the match stands. | (the desk's line along the bottom) |
| B-15 | Round highlights (`replay`) | The round winner's two best moments in it, again, from the far side camera; "Round {n} highlights", Replay. | The call as it was |
| B-16 | The end state, fought (`endfight`) | A pin or a submission fought to the last; seen from close in. | {A} works the {part} |
| B-17 | The finish (`end`) | The pin (the referee down at the shoulders, slapping the mat) or the tap (the referee waves it off). | {A} pins {D}: {hold} / {D} taps to the {hold} |
| B-18 | The result (`result`) | The referee takes the winner's wrist low, then lifts the arm; the loser slumps. | {W} wins by pin / submission / on points / technical superiority |
| B-19 | The winner to the front stands (`flex`) | The winner square to the front stands, both fists pumping together, looking one way along them, then the other; the loser walks back to their chair, head down. | — |
| B-20 | To the back stands (`flexback`) | The winner turns to the back stands, pumping; the loser sits, head in hands. | — |

## 2. Standing and breaking

| ID | State | Seen |
| --- | --- | --- |
| S-01 | Closed in (`stance`) | Both crouched, hand fighting, close. |
| S-02 | Apart (`apart`) | Both crouched a step apart, hand fighting. |
| S-03 | The shot (`lunge`) | A shoots in low at D. |
| S-04 | Broken out, own side (`escape`) | D away the way they broke, still going, arms flung back; A sprawled forward after them on a hand. |
| S-05 | Broken out, across (`escapeX`) | D past A and away on the far side, still going; A sprawled forward the way they were going (the sides have changed). |
| S-06 | The roll (`tuck`) | D tucked in a ball, rolling along the mat (a whole turn), then up. |

## 3. Grips and holds

Each hold as it goes on (*in the air*, for a slam), as it is held (T2), and its end state (the pin or the submission,
fought to the last).

| ID | State | Name | Seen |
| --- | --- | --- | --- |
| S-07 | `grip:waist` | Grab waist (T1) | A goes round behind D (the sides change), arms round D's waist, A's near arm over the front; D faces away, bent, hands on the grip, legs out |
| S-08 | `grip:leg` | Grab leg (T1) | A shoots low onto D's leg; D snared, hopping, facing A |
| S-09 | `grip:head` | Grab head (T1) | A in a front headlock: D's head tucked under A's arm at the shoulder |
| S-10 | `grip:arm` | Grab arm (T1) | Drawn as the waist grab: A goes round behind D (the sides change) holding D's arm; D faces away |
| S-11 | `air:suplex` | Suplex, in the air | A, behind, lifts D up and back off the mat; D's legs kick in the air |
| S-12 | `hold:suplex` | Suplex (T2, from the waist grip) | A presses from the side; D on their back, shoulders up off the mat, bridging |
| S-13 | `end:suplex` | Suplex: pin | A lies across D's chest; D flat on their back, bridging to get a shoulder up |
| S-14 | `hold:armlock` | Armlock behind the back (T2, from the waist grip) | A cranks D's arm up behind D's back; D flat on their front |
| S-15 | `end:armlock` | Armlock behind the back: submission | A rides on top; D flat on their front, the arm trapped behind |
| S-16 | `air:trip` | Trip and ride, in the air | A, behind, trips D back over A's leg |
| S-17 | `hold:trip` | Trip and ride (T2, from the waist grip) | A half over D; D on all fours |
| S-18 | `end:trip` | Trip and ride: pin | A rides D; D flat on their front |
| S-19 | `hold:nelson` | Full nelson (T2, from the waist grip) | A kneels behind D, both arms under D's and hands behind D's neck; D kneels, bent forward |
| S-20 | `end:nelson` | Full nelson: submission | A rides D flat; the nelson locked on |
| S-21 | `air:leglift` | Leg lift slam, in the air | A lifts D's leg high; D hops on the other foot |
| S-22 | `hold:leglift` | Leg lift slam (T2, from the leg grip) | A stands holding D's legs; D on their back, legs up |
| S-23 | `end:leglift` | Leg lift slam: pin | A presses D's legs down; D on their back, legs up |
| S-24 | `hold:fireman` | Fireman's rack (T2, from the leg grip) | A carries D across the shoulders, standing |
| S-25 | `end:fireman` | Fireman's rack: submission | A racks D high over the shoulders; D kicks |
| S-26 | `air:legslam` | Lift and slam, in the air | A lifts D by the legs, chest to chest, up off the mat |
| S-27 | `hold:legslam` | Lift and slam (T2, from the leg grip) | A rides D; D on their back, shoulders up |
| S-28 | `end:legslam` | Lift and slam: pin | A chest to chest on D; D flat on their back |
| S-29 | `hold:legcrank` | Leg-and-neck crank (T2, from the leg grip) | A stands over D cranking D's leg up to D's head; D curled on their back |
| S-30 | `end:legcrank` | Leg-and-neck crank: submission | A presses down; D curled up tight |
| S-31 | `hold:headlock` | Headlock squeeze (T2, from the head grip) | A tucks D's head under the arm; D bent low |
| S-32 | `end:headlock` | Headlock squeeze: submission | A kneels beside D squeezing the head; D on their back |
| S-33 | `hold:halfnelson` | Half nelson (T2, from the head grip) | A over D, one arm under D's; D on all fours |
| S-34 | `end:halfnelson` | Half nelson: submission | A on the mat at D's side turning D; D on their back, the arm caught |
| S-35 | `hold:cradle` | Cradle (T2, from the head grip) | A kneels, locking D's head and leg together; D curled |
| S-36 | `end:cradle` | Cradle: submission | A across D; D curled on their back |
| S-37 | `air:frontslam` | Front lift slam, in the air | A lifts D upside down from the front |
| S-38 | `hold:frontslam` | Front lift slam (T2, from the head grip) | A kneels beside D; D on their back, shoulders up |
| S-39 | `end:frontslam` | Front lift slam: pin | A presses from the side; D flat on their back |
| S-40 | `hold:armbar` | Arm bar (T2, from the arm grip) | A sits with D's arm across them; D on their back, the arm up |
| S-41 | `end:armbar` | Arm bar: submission | A lies back with the arm straight; D on their back |
| S-42 | `hold:armwrap` | Standing arm wrap (T2, from the arm grip) | A, at D's side standing, wraps D's arm; D twisted |
| S-43 | `end:armwrap` | Standing arm wrap: submission | A wraps it tight; D buckles at the knees |
| S-44 | `air:dragsweep` | Drag and sweep, in the air | A drags D's arm and sweeps the leg; D topples back over it |
| S-45 | `hold:dragsweep` | Drag and sweep (T2, from the arm grip) | A on the mat at D's side; D on their back, shoulders up |
| S-46 | `end:dragsweep` | Drag and sweep: pin | A across D; D flat on their back |
| S-47 | `air:headthrow` | Headlock throw, in the air | A throws D over by the head; D flipped through the air |
| S-48 | `hold:headthrow` | Headlock throw (T2, from the arm grip) | A presses from the side; D on their back, shoulders up |
| S-49 | `end:headthrow` | Headlock throw: pin | A kneels beside D squeezing; D flat on their back |

## 4. Outcomes

What each guess leads to, the way it is animated, the call and the points (to A unless said). **Breaks** (a block, an
escape) always show what was being done first, then the escaper breaks with their momentum: across to the far side
(the sides change) or out their own side; from the mat, a roll over the shoulder; then both settle apart (S-02).

| ID | Outcome | Animated | Call | Points |
| --- | --- | --- | --- | --- |
| O-01 | Block: waist | A shoots (S-03) and the waist grab lands (`grip:waist`), then D breaks free: drives out out their own side (S-04). | {D} blocks: Protect waist | — |
| O-02 | Block: leg | A shoots (S-03) and the leg grab lands (`grip:leg`), then D breaks free: ducks through across (the sides change) (S-05). | {D} blocks: Protect leg | — |
| O-03 | Block: head | A shoots (S-03) and the head grab lands (`grip:head`), then D breaks free: ducks through across (the sides change) (S-05). | {D} blocks: Protect head | — |
| O-04 | Block: arm | A shoots (S-03) and the arm grab lands (`grip:arm`), then D breaks free: drives out out their own side (S-04). | {D} blocks: Protect arm | — |
| O-05 | Takedown: waist | A shoots (S-03) into `grip:waist` going round behind D (the sides change). | {A} executes Grab waist | 2 |
| O-06 | Takedown: leg | A shoots (S-03) into `grip:leg`. | {A} executes Grab leg | 2 |
| O-07 | Takedown: head | A shoots (S-03) into `grip:head`. | {A} executes Grab head | 2 |
| O-08 | Takedown: arm | A shoots (S-03) into `grip:arm` going round behind D (the sides change). | {A} executes Grab arm | 2 |
| O-09 | Suplex put on (from the waist grip, going for the waist) | `air:suplex` up, then down to `hold:suplex`. | {A} executes Suplex | 2 |
| O-10 | Armlock behind the back put on (from the waist grip, going for the arm) | into `hold:armlock`. | {A} executes Armlock behind the back | 2 |
| O-11 | Trip and ride put on (from the waist grip, going for the leg) | `air:trip` up, then down to `hold:trip`. | {A} executes Trip and ride | 2 |
| O-12 | Full nelson put on (from the waist grip, going for the head) | into `hold:nelson`. | {A} executes Full nelson | 2 |
| O-13 | Leg lift slam put on (from the leg grip, going for the leg) | `air:leglift` up, then down to `hold:leglift`. | {A} executes Leg lift slam | 2 |
| O-14 | Fireman's rack put on (from the leg grip, going for the arm) | into `hold:fireman`. | {A} executes Fireman's rack | 2 |
| O-15 | Lift and slam put on (from the leg grip, going for the waist) | `air:legslam` up, then down to `hold:legslam`. | {A} executes Lift and slam | 2 |
| O-16 | Leg-and-neck crank put on (from the leg grip, going for the head) | into `hold:legcrank`. | {A} executes Leg-and-neck crank | 2 |
| O-17 | Headlock squeeze put on (from the head grip, going for the head) | into `hold:headlock`. | {A} executes Headlock squeeze | 2 |
| O-18 | Half nelson put on (from the head grip, going for the arm) | into `hold:halfnelson`. | {A} executes Half nelson | 2 |
| O-19 | Cradle put on (from the head grip, going for the leg) | into `hold:cradle`. | {A} executes Cradle | 2 |
| O-20 | Front lift slam put on (from the head grip, going for the waist) | `air:frontslam` up, then down to `hold:frontslam`. | {A} executes Front lift slam | 2 |
| O-21 | Arm bar put on (from the arm grip, going for the arm) | into `hold:armbar`. | {A} executes Arm bar | 2 |
| O-22 | Standing arm wrap put on (from the arm grip, going for the waist) | into `hold:armwrap`. | {A} executes Standing arm wrap | 2 |
| O-23 | Drag and sweep put on (from the arm grip, going for the leg) | `air:dragsweep` up, then down to `hold:dragsweep`. | {A} executes Drag and sweep | 2 |
| O-24 | Headlock throw put on (from the arm grip, going for the head) | `air:headthrow` up, then down to `hold:headthrow`. | {A} executes Headlock throw | 2 |
| O-25 | Escape: Suplex (from the waist grip) | the slam executes: `air:suplex` up and down onto the mat (`hold:suplex`), then D rolls across (the sides change). | {D} escapes the Suplex | 2 |
| O-26 | Escape: Armlock behind the back (from the waist grip) | the hold goes on (`hold:armlock`), then D rolls out their own side. | {D} escapes the Armlock behind the back | 2 |
| O-27 | Escape: Trip and ride (from the waist grip) | the slam executes: `air:trip` up and down onto the mat (`hold:trip`), then D drives out out their own side. | {D} escapes the Trip and ride | 2 |
| O-28 | Escape: Full nelson (from the waist grip) | the hold goes on (`hold:nelson`), then D drives out out their own side. | {D} escapes the Full nelson | 2 |
| O-29 | Escape: Leg lift slam (from the leg grip) | the slam executes: `air:leglift` up and down onto the mat (`hold:leglift`), then D rolls out their own side. | {D} escapes the Leg lift slam | 2 |
| O-30 | Escape: Fireman's rack (from the leg grip) | the hold goes on (`hold:fireman`), then D goes up and over across (the sides change). | {D} escapes the Fireman's rack | 2 |
| O-31 | Escape: Lift and slam (from the leg grip) | the slam executes: `air:legslam` up and down onto the mat (`hold:legslam`), then D rolls across (the sides change). | {D} escapes the Lift and slam | 2 |
| O-32 | Escape: Leg-and-neck crank (from the leg grip) | the hold goes on (`hold:legcrank`), then D rolls across (the sides change). | {D} escapes the Leg-and-neck crank | 2 |
| O-33 | Escape: Headlock squeeze (from the head grip) | the hold goes on (`hold:headlock`), then D ducks through across (the sides change). | {D} escapes the Headlock squeeze | 2 |
| O-34 | Escape: Half nelson (from the head grip) | the hold goes on (`hold:halfnelson`), then D drives out out their own side. | {D} escapes the Half nelson | 2 |
| O-35 | Escape: Cradle (from the head grip) | the hold goes on (`hold:cradle`), then D rolls across (the sides change). | {D} escapes the Cradle | 2 |
| O-36 | Escape: Front lift slam (from the head grip) | the slam executes: `air:frontslam` up and down onto the mat (`hold:frontslam`), then D rolls across (the sides change). | {D} escapes the Front lift slam | 2 |
| O-37 | Escape: Arm bar (from the arm grip) | the hold goes on (`hold:armbar`), then D rolls across (the sides change). | {D} escapes the Arm bar | 2 |
| O-38 | Escape: Standing arm wrap (from the arm grip) | the hold goes on (`hold:armwrap`), then D drives out out their own side. | {D} escapes the Standing arm wrap | 2 |
| O-39 | Escape: Drag and sweep (from the arm grip) | the slam executes: `air:dragsweep` up and down onto the mat (`hold:dragsweep`), then D rolls across (the sides change). | {D} escapes the Drag and sweep | 2 |
| O-40 | Escape: Headlock throw (from the arm grip) | the slam executes: `air:headthrow` up and down onto the mat (`hold:headthrow`), then D rolls across (the sides change). | {D} escapes the Headlock throw | 2 |
| O-41 | Escape from the hold: Suplex | A works a part; the hold goes deeper (`end:suplex`), then D rolls across (the sides change). | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-42 | Escape from the hold: Armlock behind the back | A works a part; the hold goes deeper (`end:armlock`), then D rolls out their own side. | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-43 | Escape from the hold: Trip and ride | A works a part; the hold goes deeper (`end:trip`), then D rolls out their own side. | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-44 | Escape from the hold: Full nelson | A works a part; the hold goes deeper (`end:nelson`), then D rolls out their own side. | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-45 | Escape from the hold: Leg lift slam | A works a part; the hold goes deeper (`end:leglift`), then D rolls out their own side. | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-46 | Escape from the hold: Fireman's rack | A works a part; the hold goes deeper (`end:fireman`), then D rolls across (the sides change). | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-47 | Escape from the hold: Lift and slam | A works a part; the hold goes deeper (`end:legslam`), then D rolls across (the sides change). | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-48 | Escape from the hold: Leg-and-neck crank | A works a part; the hold goes deeper (`end:legcrank`), then D rolls out their own side. | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-49 | Escape from the hold: Headlock squeeze | A works a part; the hold goes deeper (`end:headlock`), then D rolls across (the sides change). | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-50 | Escape from the hold: Half nelson | A works a part; the hold goes deeper (`end:halfnelson`), then D rolls across (the sides change). | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-51 | Escape from the hold: Cradle | A works a part; the hold goes deeper (`end:cradle`), then D rolls across (the sides change). | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-52 | Escape from the hold: Front lift slam | A works a part; the hold goes deeper (`end:frontslam`), then D rolls across (the sides change). | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-53 | Escape from the hold: Arm bar | A works a part; the hold goes deeper (`end:armbar`), then D rolls across (the sides change). | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-54 | Escape from the hold: Standing arm wrap | A works a part; the hold goes deeper (`end:armwrap`), then D rolls out their own side. | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-55 | Escape from the hold: Drag and sweep | A works a part; the hold goes deeper (`end:dragsweep`), then D rolls across (the sides change). | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-56 | Escape from the hold: Headlock throw | A works a part; the hold goes deeper (`end:headthrow`), then D rolls across (the sides change). | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
| O-57 | Finish: Suplex (pin) | A works a part; `end:suplex`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Suplex | — (the match ends) |
| O-58 | Finish: Armlock behind the back (submission) | A works a part; `end:armlock`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Armlock behind the back | — (the match ends) |
| O-59 | Finish: Trip and ride (pin) | A works a part; `end:trip`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Trip and ride | — (the match ends) |
| O-60 | Finish: Full nelson (submission) | A works a part; `end:nelson`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Full nelson | — (the match ends) |
| O-61 | Finish: Leg lift slam (pin) | A works a part; `end:leglift`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Leg lift slam | — (the match ends) |
| O-62 | Finish: Fireman's rack (submission) | A works a part; `end:fireman`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Fireman's rack | — (the match ends) |
| O-63 | Finish: Lift and slam (pin) | A works a part; `end:legslam`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Lift and slam | — (the match ends) |
| O-64 | Finish: Leg-and-neck crank (submission) | A works a part; `end:legcrank`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Leg-and-neck crank | — (the match ends) |
| O-65 | Finish: Headlock squeeze (submission) | A works a part; `end:headlock`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Headlock squeeze | — (the match ends) |
| O-66 | Finish: Half nelson (submission) | A works a part; `end:halfnelson`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Half nelson | — (the match ends) |
| O-67 | Finish: Cradle (submission) | A works a part; `end:cradle`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Cradle | — (the match ends) |
| O-68 | Finish: Front lift slam (pin) | A works a part; `end:frontslam`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Front lift slam | — (the match ends) |
| O-69 | Finish: Arm bar (submission) | A works a part; `end:armbar`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Arm bar | — (the match ends) |
| O-70 | Finish: Standing arm wrap (submission) | A works a part; `end:armwrap`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Standing arm wrap | — (the match ends) |
| O-71 | Finish: Drag and sweep (pin) | A works a part; `end:dragsweep`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Drag and sweep | — (the match ends) |
| O-72 | Finish: Headlock throw (pin) | A works a part; `end:headthrow`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Headlock throw | — (the match ends) |
| O-73 | The bell, in control | Held as the round runs out, then up (S-04). | {A} rides it out to the bell | — |

## 5. Rounds

A round goes to whoever scored more points in it; level, the last to score in it; nobody scoring, it is even. The
round's winner gets the round's highlights (B-15). Rounds do not decide the match: it is won by a finish, by
technical superiority, or on points over the whole match.

