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
| B-01a | Entrances (`entrance`) | From the far camera: each packer in turn out of their tunnel in their robe, down the aisle to their chair with a light on them, a fist up on the way, turned and sat; their card on the other side of the picture. | Here comes {name} |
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
| B-16 | The end state, fought (`endfight`) | A pin or a submission fought to the last, the held one thrashing; seen from close in, cutting in to the two faces (agony, strain: BC-24) for the middle of it. | {A} works the {part} |
| B-17 | The finish (`end`) | Opening on the two faces, then out to the referee: the pin (the referee down at the shoulders, slapping the mat) or the tap (the referee waves it off). | {A} pins {D}: {hold} / {D} taps to the {hold} |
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
| S-07 | `grip:waist` | Grab waist (T1) | A shoots in low and goes round behind D (the sides change) while D stays where they are, never turned, sinking into their base; A's arms round D's waist, near arm over the front; D bent, hands on the grip, legs out |
| S-08 | `grip:leg` | Grab leg (T1) | A shoots low onto D's leg; D snared, hopping, facing A |
| S-09 | `grip:head` | Grab head (T1) | A in a front headlock: D's head tucked under A's arm at the shoulder |
| S-10 | `grip:arm` | Grab arm (T1) | Drawn as the waist grab: A goes round behind D (the sides change) holding D's arm; D faces away |
| S-11 | `air:suplex` | Suplex, in the air | A, behind, lifts D up and back off the mat; D's legs kick in the air |
| S-12 | `hold:suplex` | Suplex (T2, from the waist grip) | A presses from the side; D on their back, shoulders up off the mat, bridging |
| S-13 | `end:suplex` | Suplex: pin | A lies across D's chest; D flat on their back, bridging to get a shoulder up |
| S-14 | `hold:armlock` | Armlock behind the back (T2, from the waist grip) | A cranks D's arm up behind D's back; D flat on their front |
| S-15 | `end:armlock` | Armlock behind the back: submission | A rides on top; D flat on their front, the arm trapped behind |
| S-16 | `air:trip` | Ankle lock, the trip in the air | A, behind, trips D back over A's leg |
| S-17 | `hold:trip` | Ankle lock (T2, from the waist grip) | A kneels at D's feet with D's ankle in both hands; D flat on their front, the leg bent up |
| S-18 | `end:trip` | Ankle lock: submission | A sits back on the mat cranking the ankle, D's leg pulled straight up into A's arms; D flat on their front |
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
| S-30 | `end:legcrank` | Leg-and-neck crank: pin | A presses down; D curled up tight |
| S-31 | `hold:headlock` | Headlock squeeze (T2, from the head grip) | A tucks D's head under the arm; D bent low |
| S-32 | `end:headlock` | Headlock squeeze: pin | A lies across D's chest, the head locked; D flat on their back |
| S-33 | `hold:halfnelson` | Half nelson (T2, from the head grip) | A over D, one arm under D's; D on all fours |
| S-34 | `end:halfnelson` | Half nelson: pin | A on the mat at D's side turning D; D on their back, the arm caught |
| S-35 | `hold:cradle` | Cradle (T2, from the head grip) | A kneels, locking D's head and leg together; D curled |
| S-36 | `end:cradle` | Cradle: pin | A across D; D curled on their back |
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

What each guess leads to, the way it is animated, the call and the points (to A unless said). Every shoot plays out
in order: both pick their play; the attacker's move is played out to its end (the grab lands; the hold goes on, a
slam up and down; the hold goes deeper) and held there a moment; only then is the defender's play shown. Held: the
next shoot starts from that hold. **Breaks** (a block, an escape): from that end spot the escaper breaks out with
their momentum, across to the far side (the sides change) or out their own side, one of the ways in the table below
(E-01..07); then both settle apart (S-02). Reversed: section 6.

| ID | Escaper at the end of the move | The ways out (picked by the seed) |
| --- | --- | --- |
| E-01 | Standing or crouched | Drive out (through, past or away), or spin out, turned toward the camera on the way |
| E-02 | On the back | Roll back over the shoulder and up; or shrimp: hips slide out along the mat, sit up, up a knee at a time |
| E-03 | Face down | Sit out (sit through, turned away), then up a knee at a time; stand up out of it; or roll |
| E-04 | On the knees or all fours | Sit out, then up; or stand up, a knee at a time |
| E-05 | Low on the mat | Roll; or stand up |
| E-06 | In the air | Drive out (over the top and down the far side, from over the shoulder) |
| E-07 | Every way | The attacker, losing it, at the same time, through their own in-betweens (section 8): stumbling forward from standing, down on the hands from the mat |
| E-08 | Carried over the shoulders (the fireman's rack) | A tumble off over the back, head first, falling as they turn, rolled out along the mat and up off a knee; the carrier dropped to a knee |
| E-09 | Where each ends | Low and moving away (a standing escape, a sit-out, a stand-up); coming up off a knee (a roll, a shrimp, the tumble); then both settle apart about where the break left them |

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
| O-11 | Ankle lock put on (from the waist grip, going for the leg) | The trip: `air:trip`, D over A's leg and down, then `hold:trip`, the ankle taken. | {A} executes Ankle lock | 2 |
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
| O-27 | Escape: Ankle lock (from the waist grip) | the slam executes: `air:trip` up and down onto the mat (`hold:trip`), then D drives out out their own side. | {D} escapes the Ankle lock | 2 |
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
| O-43 | Escape from the hold: Ankle lock | A works a part; the hold goes deeper (`end:trip`), then D rolls out their own side. | {A} works the {part}, then {D} slips the {part} and escapes | 4 |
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
| O-59 | Finish: Ankle lock (submission) | A works a part; `end:trip`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Ankle lock | — (the match ends) |
| O-60 | Finish: Full nelson (submission) | A works a part; `end:nelson`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Full nelson | — (the match ends) |
| O-61 | Finish: Leg lift slam (pin) | A works a part; `end:leglift`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Leg lift slam | — (the match ends) |
| O-62 | Finish: Fireman's rack (submission) | A works a part; `end:fireman`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Fireman's rack | — (the match ends) |
| O-63 | Finish: Lift and slam (pin) | A works a part; `end:legslam`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Lift and slam | — (the match ends) |
| O-64 | Finish: Leg-and-neck crank (pin) | A works a part; `end:legcrank`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Leg-and-neck crank | — (the match ends) |
| O-65 | Finish: Headlock squeeze (pin) | A works a part; `end:headlock`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Headlock squeeze | — (the match ends) |
| O-66 | Finish: Half nelson (pin) | A works a part; `end:halfnelson`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Half nelson | — (the match ends) |
| O-67 | Finish: Cradle (pin) | A works a part; `end:cradle`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Cradle | — (the match ends) |
| O-68 | Finish: Front lift slam (pin) | A works a part; `end:frontslam`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Front lift slam | — (the match ends) |
| O-69 | Finish: Arm bar (submission) | A works a part; `end:armbar`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Arm bar | — (the match ends) |
| O-70 | Finish: Standing arm wrap (submission) | A works a part; `end:armwrap`, fought to the last (B-16), then the tap, and the referee waves it off (B-17). | {D} taps to the Standing arm wrap | — (the match ends) |
| O-71 | Finish: Drag and sweep (pin) | A works a part; `end:dragsweep`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Drag and sweep | — (the match ends) |
| O-72 | Finish: Headlock throw (pin) | A works a part; `end:headthrow`, fought to the last (B-16), then the shoulders down and the referee slaps the mat (B-17). | {A} pins {D}: Headlock throw | — (the match ends) |
| O-73 | The bell, in control | Held as the round runs out, then up (S-04). | {A} rides it out to the bell | — |

## 5. Rounds

A round's stats count each packer's points, takedowns, holds, escapes and reversals in it. A round goes to whoever
scored more points in it; level, the last to score in it; nobody scoring, it is even. The
round's winner gets the round's highlights (B-15). Rounds do not decide the match: it is won by a finish, by
technical superiority, or on points over the whole match.

## 6. Reversals

A defender who reads the move breaks out through one of the three other parts (by their own taste; the tuner's
*Reversals* sets how much they favour the opposite one). Through the part **opposite** the one attacked (head against
waist, arm against leg) it is a **reversal**: the move is played out to its end as it would be and held there a moment, then the defender turns it from
that spot to the start of their own move (a shot, for a grab; their grip, for a hold), then plays that move out
(their slam up and down), both coming
round (turning through the angles between, never flipped), the reverser up and over the top, into the reverser's own
grip or hold on the one who was attacking. A grab or a hold going on reverses into a grip (T1); a finish going on
reverses into a hold (T2): the hold the reverser's grip makes on the part that was being worked. Only the reverser
scores, as that takedown is: 2 for a grip, 4 for a hold. The sides stay as they are, unless the reverser's grip goes
round behind (waist, arm). The reversed packer gets the usual chance on the next shoot: escape, or reverse it back.

| ID | Reversal | Animated | Call | Points |
| --- | --- | --- | --- | --- |
| O-74 | A's waist grab reversed (through the head) | The waist grab lands (`grip:waist`), then D turns it and comes round into `grip:head` (S-09) on A. | {D} reverses: Grab head | 2 to D |
| O-75 | A's leg grab reversed (through the arm) | The leg grab lands (`grip:leg`), then D turns it and comes round into `grip:arm` (S-10) on A. | {D} reverses: Grab arm | 2 to D |
| O-76 | A's head grab reversed (through the waist) | The head grab lands (`grip:head`), then D turns it and comes round into `grip:waist` (S-07) on A. | {D} reverses: Grab waist | 2 to D |
| O-77 | A's arm grab reversed (through the leg) | The arm grab lands (`grip:arm`), then D turns it and comes round into `grip:leg` (S-08) on A. | {D} reverses: Grab leg | 2 to D |
| O-78 | Suplex reversed (through the head) | the slam goes up (`air:suplex`) and down (`hold:suplex`), then D turns it and comes round into `grip:head` (S-09) on A. | {D} reverses: Grab head | 2 to D |
| O-79 | Armlock behind the back reversed (through the leg) | the hold goes on (`hold:armlock`), then D turns it and comes round into `grip:leg` (S-08) on A. | {D} reverses: Grab leg | 2 to D |
| O-80 | Ankle lock reversed (through the arm) | the slam goes up (`air:trip`) and down (`hold:trip`), then D turns it and comes round into `grip:arm` (S-10) on A. | {D} reverses: Grab arm | 2 to D |
| O-81 | Full nelson reversed (through the waist) | the hold goes on (`hold:nelson`), then D turns it and comes round into `grip:waist` (S-07) on A. | {D} reverses: Grab waist | 2 to D |
| O-82 | Leg lift slam reversed (through the arm) | the slam goes up (`air:leglift`) and down (`hold:leglift`), then D turns it and comes round into `grip:arm` (S-10) on A. | {D} reverses: Grab arm | 2 to D |
| O-83 | Fireman's rack reversed (through the leg) | the hold goes on (`hold:fireman`), then D turns it and comes round into `grip:leg` (S-08) on A. | {D} reverses: Grab leg | 2 to D |
| O-84 | Lift and slam reversed (through the head) | the slam goes up (`air:legslam`) and down (`hold:legslam`), then D turns it and comes round into `grip:head` (S-09) on A. | {D} reverses: Grab head | 2 to D |
| O-85 | Leg-and-neck crank reversed (through the waist) | the hold goes on (`hold:legcrank`), then D turns it and comes round into `grip:waist` (S-07) on A. | {D} reverses: Grab waist | 2 to D |
| O-86 | Headlock squeeze reversed (through the waist) | the hold goes on (`hold:headlock`), then D turns it and comes round into `grip:waist` (S-07) on A. | {D} reverses: Grab waist | 2 to D |
| O-87 | Half nelson reversed (through the leg) | the hold goes on (`hold:halfnelson`), then D turns it and comes round into `grip:leg` (S-08) on A. | {D} reverses: Grab leg | 2 to D |
| O-88 | Cradle reversed (through the arm) | the hold goes on (`hold:cradle`), then D turns it and comes round into `grip:arm` (S-10) on A. | {D} reverses: Grab arm | 2 to D |
| O-89 | Front lift slam reversed (through the head) | the slam goes up (`air:frontslam`) and down (`hold:frontslam`), then D turns it and comes round into `grip:head` (S-09) on A. | {D} reverses: Grab head | 2 to D |
| O-90 | Arm bar reversed (through the leg) | the hold goes on (`hold:armbar`), then D turns it and comes round into `grip:leg` (S-08) on A. | {D} reverses: Grab leg | 2 to D |
| O-91 | Standing arm wrap reversed (through the head) | the hold goes on (`hold:armwrap`), then D turns it and comes round into `grip:head` (S-09) on A. | {D} reverses: Grab head | 2 to D |
| O-92 | Drag and sweep reversed (through the arm) | the slam goes up (`air:dragsweep`) and down (`hold:dragsweep`), then D turns it and comes round into `grip:arm` (S-10) on A. | {D} reverses: Grab arm | 2 to D |
| O-93 | Headlock throw reversed (through the waist) | the slam goes up (`air:headthrow`) and down (`hold:headthrow`), then D turns it and comes round into `grip:waist` (S-07) on A. | {D} reverses: Grab waist | 2 to D |

A finish going on, reversed: by the hold A is in and the part A works, the hold D reverses into (D's grip is the
opposite of the part worked). Animated: the hold goes deeper (`end:…`), then D turns it into their hold. Call: *{D}
reverses into the {hold}*. 4 to D.

| ID | A's hold | Works the waist → D's hold | Works the leg → | Works the head → | Works the arm → |
| --- | --- | --- | --- | --- | --- |
| O-94 | Suplex | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-95 | Armlock behind the back | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-96 | Ankle lock | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-97 | Full nelson | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-98 | Leg lift slam | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-99 | Fireman's rack | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-100 | Lift and slam | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-101 | Leg-and-neck crank | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-102 | Headlock squeeze | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-103 | Half nelson | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-104 | Cradle | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-105 | Front lift slam | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-106 | Arm bar | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-107 | Standing arm wrap | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-108 | Drag and sweep | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |
| O-109 | Headlock throw | Front lift slam (grip head, `hold:frontslam`) | Drag and sweep (grip arm, `hold:dragsweep`) | Full nelson (grip waist, `hold:nelson`) | Fireman's rack (grip leg, `hold:fireman`) |

## 7. Every move, start to finish

Each move by what is seen when it is **triggered**, when the defender **breaks** it (a block, or an escape), when
they **reverse** it, and when it is **executed**; then what can follow from there. IDs as above (S- for a pose, O-
for an outcome).

### The grabs (T1)

| ID | Move | Triggered | Broken | Reversed | Executed | Follow-ups |
| --- | --- | --- | --- | --- | --- | --- |
| M-01 | Grab waist | A shoots in (S-03) for the waist | Blocked: the grab lands, then D breaks out (O-01) | Through the head: D comes round into their head grab (O-74) | `grip:waist` (S-07), 2 to A (O-05) | From the waist grip: Suplex (going for the waist), Ankle lock (going for the leg), Full nelson (going for the head), Armlock behind the back (going for the arm); or D escapes or reverses |
| M-02 | Grab leg | A shoots in (S-03) for the leg | Blocked: the grab lands, then D breaks out (O-02) | Through the arm: D comes round into their arm grab (O-75) | `grip:leg` (S-08), 2 to A (O-06) | From the leg grip: Lift and slam (going for the waist), Leg lift slam (going for the leg), Leg-and-neck crank (going for the head), Fireman's rack (going for the arm); or D escapes or reverses |
| M-03 | Grab head | A shoots in (S-03) for the head | Blocked: the grab lands, then D breaks out (O-03) | Through the waist: D comes round into their waist grab (O-76) | `grip:head` (S-09), 2 to A (O-07) | From the head grip: Front lift slam (going for the waist), Cradle (going for the leg), Headlock squeeze (going for the head), Half nelson (going for the arm); or D escapes or reverses |
| M-04 | Grab arm | A shoots in (S-03) for the arm | Blocked: the grab lands, then D breaks out (O-04) | Through the leg: D comes round into their leg grab (O-77) | `grip:arm` (S-10), 2 to A (O-08) | From the arm grip: Standing arm wrap (going for the waist), Drag and sweep (going for the leg), Headlock throw (going for the head), Arm bar (going for the arm); or D escapes or reverses |

### The holds (T2)

| ID | Hold | Triggered | Broken | Reversed | Executed | Follow-ups |
| --- | --- | --- | --- | --- | --- | --- |
| M-05 | Suplex | From the waist grip (S-07), A goes for the waist | Escaped: the hold goes on, then D breaks out, 2 to A (O-25) | Through the head: D comes round into their head grab (O-78) | `air:suplex` (S-11) then `hold:suplex` (S-12), 2 to A (O-09) | A works any part for the finish (O-57); D slips it (O-41) or reverses it (section 6) |
| M-06 | Armlock behind the back | From the waist grip (S-07), A goes for the arm | Escaped: the hold goes on, then D breaks out, 2 to A (O-26) | Through the leg: D comes round into their leg grab (O-79) | `hold:armlock` (S-14), 2 to A (O-10) | A works any part for the finish (O-58); D slips it (O-42) or reverses it (section 6) |
| M-07 | Ankle lock | From the waist grip (S-07), A goes for the leg | Escaped: the hold goes on, then D breaks out, 2 to A (O-27) | Through the arm: D comes round into their arm grab (O-80) | `air:trip` (S-16) then `hold:trip` (S-17), 2 to A (O-11) | A works any part for the finish (O-59); D slips it (O-43) or reverses it (section 6) |
| M-08 | Full nelson | From the waist grip (S-07), A goes for the head | Escaped: the hold goes on, then D breaks out, 2 to A (O-28) | Through the waist: D comes round into their waist grab (O-81) | `hold:nelson` (S-19), 2 to A (O-12) | A works any part for the finish (O-60); D slips it (O-44) or reverses it (section 6) |
| M-09 | Leg lift slam | From the leg grip (S-08), A goes for the leg | Escaped: the hold goes on, then D breaks out, 2 to A (O-29) | Through the arm: D comes round into their arm grab (O-82) | `air:leglift` (S-21) then `hold:leglift` (S-22), 2 to A (O-13) | A works any part for the finish (O-61); D slips it (O-45) or reverses it (section 6) |
| M-10 | Fireman's rack | From the leg grip (S-08), A goes for the arm | Escaped: the hold goes on, then D breaks out, 2 to A (O-30) | Through the leg: D comes round into their leg grab (O-83) | `hold:fireman` (S-24), 2 to A (O-14) | A works any part for the finish (O-62); D slips it (O-46) or reverses it (section 6) |
| M-11 | Lift and slam | From the leg grip (S-08), A goes for the waist | Escaped: the hold goes on, then D breaks out, 2 to A (O-31) | Through the head: D comes round into their head grab (O-84) | `air:legslam` (S-26) then `hold:legslam` (S-27), 2 to A (O-15) | A works any part for the finish (O-63); D slips it (O-47) or reverses it (section 6) |
| M-12 | Leg-and-neck crank | From the leg grip (S-08), A goes for the head | Escaped: the hold goes on, then D breaks out, 2 to A (O-32) | Through the waist: D comes round into their waist grab (O-85) | `hold:legcrank` (S-29), 2 to A (O-16) | A works any part for the finish (O-64); D slips it (O-48) or reverses it (section 6) |
| M-13 | Headlock squeeze | From the head grip (S-09), A goes for the head | Escaped: the hold goes on, then D breaks out, 2 to A (O-33) | Through the waist: D comes round into their waist grab (O-86) | `hold:headlock` (S-31), 2 to A (O-17) | A works any part for the finish (O-65); D slips it (O-49) or reverses it (section 6) |
| M-14 | Half nelson | From the head grip (S-09), A goes for the arm | Escaped: the hold goes on, then D breaks out, 2 to A (O-34) | Through the leg: D comes round into their leg grab (O-87) | `hold:halfnelson` (S-33), 2 to A (O-18) | A works any part for the finish (O-66); D slips it (O-50) or reverses it (section 6) |
| M-15 | Cradle | From the head grip (S-09), A goes for the leg | Escaped: the hold goes on, then D breaks out, 2 to A (O-35) | Through the arm: D comes round into their arm grab (O-88) | `hold:cradle` (S-35), 2 to A (O-19) | A works any part for the finish (O-67); D slips it (O-51) or reverses it (section 6) |
| M-16 | Front lift slam | From the head grip (S-09), A goes for the waist | Escaped: the hold goes on, then D breaks out, 2 to A (O-36) | Through the head: D comes round into their head grab (O-89) | `air:frontslam` (S-37) then `hold:frontslam` (S-38), 2 to A (O-20) | A works any part for the finish (O-68); D slips it (O-52) or reverses it (section 6) |
| M-17 | Arm bar | From the arm grip (S-10), A goes for the arm | Escaped: the hold goes on, then D breaks out, 2 to A (O-37) | Through the leg: D comes round into their leg grab (O-90) | `hold:armbar` (S-40), 2 to A (O-21) | A works any part for the finish (O-69); D slips it (O-53) or reverses it (section 6) |
| M-18 | Standing arm wrap | From the arm grip (S-10), A goes for the waist | Escaped: the hold goes on, then D breaks out, 2 to A (O-38) | Through the head: D comes round into their head grab (O-91) | `hold:armwrap` (S-42), 2 to A (O-22) | A works any part for the finish (O-70); D slips it (O-54) or reverses it (section 6) |
| M-19 | Drag and sweep | From the arm grip (S-10), A goes for the leg | Escaped: the hold goes on, then D breaks out, 2 to A (O-39) | Through the arm: D comes round into their arm grab (O-92) | `air:dragsweep` (S-44) then `hold:dragsweep` (S-45), 2 to A (O-23) | A works any part for the finish (O-71); D slips it (O-55) or reverses it (section 6) |
| M-20 | Headlock throw | From the arm grip (S-10), A goes for the head | Escaped: the hold goes on, then D breaks out, 2 to A (O-40) | Through the waist: D comes round into their waist grab (O-93) | `air:headthrow` (S-47) then `hold:headthrow` (S-48), 2 to A (O-24) | A works any part for the finish (O-72); D slips it (O-56) or reverses it (section 6) |

### The finishes (T3)

| ID | Finish | Triggered | Broken | Reversed | Executed | Follow-ups |
| --- | --- | --- | --- | --- | --- | --- |
| M-21 | Suplex: pin | In the hold (S-12), A works a part | Slipped: the hold goes deeper (`end:suplex`, S-13), then D breaks out, 4 to A (O-41) | Through the part opposite the one worked: D into their hold (section 6, the Suplex row) | `end:suplex` (S-13) fought to the last, then the pin (O-57) | The match ends (B-17, B-18) |
| M-22 | Armlock behind the back: submission | In the hold (S-14), A works a part | Slipped: the hold goes deeper (`end:armlock`, S-15), then D breaks out, 4 to A (O-42) | Through the part opposite the one worked: D into their hold (section 6, the Armlock behind the back row) | `end:armlock` (S-15) fought to the last, then the tap (O-58) | The match ends (B-17, B-18) |
| M-23 | Ankle lock: submission | In the hold (S-17), A works a part | Slipped: the hold goes deeper (`end:trip`, S-18), then D breaks out, 4 to A (O-43) | Through the part opposite the one worked: D into their hold (section 6, the Ankle lock row) | `end:trip` (S-18) fought to the last, then the tap (O-59) | The match ends (B-17, B-18) |
| M-24 | Full nelson: submission | In the hold (S-19), A works a part | Slipped: the hold goes deeper (`end:nelson`, S-20), then D breaks out, 4 to A (O-44) | Through the part opposite the one worked: D into their hold (section 6, the Full nelson row) | `end:nelson` (S-20) fought to the last, then the tap (O-60) | The match ends (B-17, B-18) |
| M-25 | Leg lift slam: pin | In the hold (S-22), A works a part | Slipped: the hold goes deeper (`end:leglift`, S-23), then D breaks out, 4 to A (O-45) | Through the part opposite the one worked: D into their hold (section 6, the Leg lift slam row) | `end:leglift` (S-23) fought to the last, then the pin (O-61) | The match ends (B-17, B-18) |
| M-26 | Fireman's rack: submission | In the hold (S-24), A works a part | Slipped: the hold goes deeper (`end:fireman`, S-25), then D breaks out, 4 to A (O-46) | Through the part opposite the one worked: D into their hold (section 6, the Fireman's rack row) | `end:fireman` (S-25) fought to the last, then the tap (O-62) | The match ends (B-17, B-18) |
| M-27 | Lift and slam: pin | In the hold (S-27), A works a part | Slipped: the hold goes deeper (`end:legslam`, S-28), then D breaks out, 4 to A (O-47) | Through the part opposite the one worked: D into their hold (section 6, the Lift and slam row) | `end:legslam` (S-28) fought to the last, then the pin (O-63) | The match ends (B-17, B-18) |
| M-28 | Leg-and-neck crank: pin | In the hold (S-29), A works a part | Slipped: the hold goes deeper (`end:legcrank`, S-30), then D breaks out, 4 to A (O-48) | Through the part opposite the one worked: D into their hold (section 6, the Leg-and-neck crank row) | `end:legcrank` (S-30) fought to the last, then the pin (O-64) | The match ends (B-17, B-18) |
| M-29 | Headlock squeeze: pin | In the hold (S-31), A works a part | Slipped: the hold goes deeper (`end:headlock`, S-32), then D breaks out, 4 to A (O-49) | Through the part opposite the one worked: D into their hold (section 6, the Headlock squeeze row) | `end:headlock` (S-32) fought to the last, then the pin (O-65) | The match ends (B-17, B-18) |
| M-30 | Half nelson: pin | In the hold (S-33), A works a part | Slipped: the hold goes deeper (`end:halfnelson`, S-34), then D breaks out, 4 to A (O-50) | Through the part opposite the one worked: D into their hold (section 6, the Half nelson row) | `end:halfnelson` (S-34) fought to the last, then the pin (O-66) | The match ends (B-17, B-18) |
| M-31 | Cradle: pin | In the hold (S-35), A works a part | Slipped: the hold goes deeper (`end:cradle`, S-36), then D breaks out, 4 to A (O-51) | Through the part opposite the one worked: D into their hold (section 6, the Cradle row) | `end:cradle` (S-36) fought to the last, then the pin (O-67) | The match ends (B-17, B-18) |
| M-32 | Front lift slam: pin | In the hold (S-38), A works a part | Slipped: the hold goes deeper (`end:frontslam`, S-39), then D breaks out, 4 to A (O-52) | Through the part opposite the one worked: D into their hold (section 6, the Front lift slam row) | `end:frontslam` (S-39) fought to the last, then the pin (O-68) | The match ends (B-17, B-18) |
| M-33 | Arm bar: submission | In the hold (S-40), A works a part | Slipped: the hold goes deeper (`end:armbar`, S-41), then D breaks out, 4 to A (O-53) | Through the part opposite the one worked: D into their hold (section 6, the Arm bar row) | `end:armbar` (S-41) fought to the last, then the tap (O-69) | The match ends (B-17, B-18) |
| M-34 | Standing arm wrap: submission | In the hold (S-42), A works a part | Slipped: the hold goes deeper (`end:armwrap`, S-43), then D breaks out, 4 to A (O-54) | Through the part opposite the one worked: D into their hold (section 6, the Standing arm wrap row) | `end:armwrap` (S-43) fought to the last, then the tap (O-70) | The match ends (B-17, B-18) |
| M-35 | Drag and sweep: pin | In the hold (S-45), A works a part | Slipped: the hold goes deeper (`end:dragsweep`, S-46), then D breaks out, 4 to A (O-55) | Through the part opposite the one worked: D into their hold (section 6, the Drag and sweep row) | `end:dragsweep` (S-46) fought to the last, then the pin (O-71) | The match ends (B-17, B-18) |
| M-36 | Headlock throw: pin | In the hold (S-48), A works a part | Slipped: the hold goes deeper (`end:headthrow`, S-49), then D breaks out, 4 to A (O-56) | Through the part opposite the one worked: D into their hold (section 6, the Headlock throw row) | `end:headthrow` (S-49) fought to the last, then the pin (O-72) | The match ends (B-17, B-18) |

## 8. In between: getting up, going down, turning

Every pose is in a posture: in the air, on the back, on the front, low (sat on the mat, across, on the chest), on the
knees (kneeling, all fours), crouched, standing. A blend between postures more than a step apart is never one slide:
it goes through the in-between poses below, at an even speed (each stretch timed by how far the body moves in it), and
takes longer the more there are to go through (a third of a second each, as long as the beat allows). The way is picked
from the two poses and the beat's seed, so the same get-up is not seen twice running. Facing turns through
three-quarters, never flips.

| ID | In-between | Seen |
| --- | --- | --- |
| S-50 | `sitUp` | Sat up on the mat, hands behind, knees up |
| S-51 | `pushUp` | Pushed up off the chest on straight arms, legs along the mat |
| S-52 | `kneelUp` | Up on one knee, the other foot planted |
| S-53 | `kneel`, `allFours`, `tuck`, `backUp` | (poses above, used as in-betweens too) |

| ID | From → to | The ways (one picked) |
| --- | --- | --- |
| T-01 | Off the back, going the way the head is | Back over the shoulder (S-06), onto all fours, up on one knee |
| T-02 | Off the back, going the other way | Sit up, up on one knee; or sit up, kneel, up on one knee; or rock up, sit up, up on one knee |
| T-03 | Off the front | Push up, all fours, one knee; or push up, one knee; or push up, kneel, one knee |
| T-04 | From low (across, on the chest, sat) | Face down: all fours or push up, then one knee; face up: sit up or kneel, then one knee |
| T-05 | From the knees to standing | Up on one knee; or kneel up, then one knee |
| T-06 | Down to the mat | The same ways, backwards (a crouch to one knee, kneel, sit, down) |
| T-07 | Back to front, front to back | A roll (S-06) |

Used everywhere a pose changes: the moves (a grip to a hold, a hold going deeper, the slams up and down), the breaks
and the reversals, the bell (up off the mat), the referee's raise (the winner and the loser up off the mat).

## 9. Reversals: how they are turned

After the move is played out to its end (section 6), the reverser turns it to the start of their own move (their shot
for a T1, their grip for a T2) one of these ways, both bodies through the in-betweens, then plays their move out; they turn it, by where they are and where they end up,
picked by the seed:

| ID | Where | The ways |
| --- | --- | --- |
| R-01 | Standing, ending the other side of A | Ducking under the arm, head and shoulders down, up behind; or swinging wide round behind, turned toward the camera on the way |
| R-02 | Standing, staying their side | Pivoting A down and round them; or swinging wide round |
| R-03 | On the mat | Coming over the top; or bridging, hips up under A, turning in |

## 10. Phases: circling, first contact, counters, escapes, ring-outs

Since 10 December every first contact comes out of circling, and every answer is an element (docs/SPORTS-TV.md, Stage
5). The rest of this list still holds for what is drawn; the guesses are now elements: the waist goes with power, the
leg with speed, the head with technique, the arm with agility, and "blocks" (O-01..04) are escapes back to circling.

| ID | Beat or state | Seen | Call |
| --- | --- | --- | --- |
| C-01 | Circling: speed (`circle`) | Sinks back, darts in stretched, carried past, settles | — |
| C-02 | Circling: agility | Crouches, springs back off the mat, lands heavy | — |
| C-03 | Circling: power | Sinks low (the level change) and stays down | — |
| C-04 | Circling: technique | Steps round, up the mat, turned toward the camera | — |
| C-05 | Both speed | Run right past each other, the sides change, and turn | They run right past each other |
| C-06 | Both technique | Circle half round: the sides change | — |
| C-07 | Aggression taken by a counter (power v speed, technique v agility) | The winner's move bigger | {A} counters, takes the lead |
| C-08 | Aggression taken by a caught escape (agility v power, speed v technique) | The winner's move bigger | {A} catches the escape, attacks |
| C-09 | Called in (five exchanges, no winner) | A shuffle in | Ref calls them in: {A} goes |
| X-01 | Arm grab countered (technique) | D sits through, legs out, takes the head on the way: into `grip:head` | {D} reverses: Grab head |
| X-02 | Leg grab countered (power) | D drives the leg back, A's waist pulled round past (pivot): into `grip:waist` | {D} reverses: Grab waist |
| X-03 | Waist grab countered (speed) | D spins round behind: into `grip:leg` | {D} reverses: Grab leg |
| X-04 | Head grab countered (agility) | D ducks under: into `grip:arm` | {D} reverses: Grab arm |
| X-05 | Counter blunted (A stronger in it) | An escape instead | {A} too strong to counter |
| E-10 | Arm grab escaped (power, speed) | Down to the knees, the arm untwisted, turned to face, up and backing off | {D} escapes: Power out / Speed out |
| E-11 | Leg grab escaped (agility, technique) | Leg driven back, A twisted away, they switch places | {D} escapes: Agility out / Technique out |
| E-12 | Escape caught (A stronger in it) | The grab or hold goes on | {A} catches it: {move or hold} |
| R-10 | Out of the ring (`ringout`) | Backed over the line, arms flung, caught; the other comes up tall; the referee points | {D} out of the ring! Point {A} |
| R-11 | Back to the middle (`recenter`) | Up, walked back, down into the crouch apart | — |

Every state above is drawn side on and then turned to where the pair is on the ring (MR-3): the line between the two
at any angle, the one further back higher up the picture and drawn first.
