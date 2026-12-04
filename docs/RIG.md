# The sport rig: joints, bones and parameters

*Written from `js/ui/body.js` by `node tools/rig-params.mjs`, so it is always the rig as built.*

## Space and units

- **Axes:** body space, with x the way the body faces, y up and z to its right. The ground is at y = 0.
- **Angles:** degrees. Zero is the joint straight and neutral (stood upright, arms at the sides, thumbs forward); the rest stance is a pose made of these angles, not a zero. Positive means the direction named in each row below. Each sign was checked by turning the joint and seeing which way the bones moved.
- **Units:** a body is 23 units tall, the same as the TV's figures. At 1.8 m, a unit is about 7.8 cm. The centimetre columns below assume that height (Hoops is 25.5 units, about 2.00 m).
- **Turns:** each joint turns in its parent's frame, applying its turns in the order listed (for example hip: flex, then abd, then rot). The left side mirrors the right, so the same numbers give the same motion on either side.

## Joints

| Joint | Parent | What it is | Turns (in order) | Each turn | Range (°) | Rest (°) |
| --- | --- | --- | --- | --- | --- | --- |
| **root** | — | the pelvis in the world (where the body is) | yaw · roll · tilt | yaw: turned about the vertical (to its left +) | free | 0 |
|  |  |  |  | roll: dropped to one side (the left hip down, the right up +) | free | 0 |
|  |  |  |  | tilt: tipped forward (anterior tilt +) | free | 8 |
|  |  |  |  | x, y, z: where it stands; y set by the feet on the ground unless given | free | 0, ground, 0 |
| **lumbar** | root | the lower back, L5 to T12 | twist · side · flex | flex: bent forward + | -30 … 55 | -8 |
|  |  |  |  | side: bent to the right + | -28 … 28 | 0 |
|  |  |  |  | twist: the front turned to the left + | -15 … 15 | 0 |
| **chest** | lumbar | the thoracic spine, T12 to the sternal notch | twist · side · flex | flex: bent forward + | -25 … 40 | 6 |
|  |  |  |  | side: bent to the right + | -22 … 22 | 0 |
|  |  |  |  | twist: the front turned to the left + | -38 … 38 | 0 |
| **neck** | chest | the cervical spine, the notch to the skull | twist · side · flex | flex: bent forward + | -40 … 40 | 6 |
|  |  |  |  | side: bent to the right + | -30 … 30 | 0 |
|  |  |  |  | twist: the front turned to the left + | -45 … 45 | 0 |
| **head** | neck | the head on the atlas (nodding, tipping, turning) | twist · side · flex | flex: bent forward + | -35 … 30 | -6 |
|  |  |  |  | side: bent to the right + | -15 … 15 | 0 |
|  |  |  |  | twist: the front turned to the left + | -35 … 35 | 0 |
| **clavL/R** | chest | the collarbone and shoulder girdle (shrug, reach) | elev · prot | elev: raised (shrugged) + | -10 … 40 | 0 |
|  |  |  |  | prot: brought forward (protracted) + | -25 … 30 | 0 |
| **shoulderL/R** | clav | the glenohumeral joint | flex · abd · rot | flex: raised forward +, back − | -65 … 180 | 6 |
|  |  |  |  | abd: raised out to the side + | -30 … 180 | 8 |
|  |  |  |  | rot: turned in (internal) + | -80 … 95 | 10 |
| **elbowL/R** | shoulder | the elbow, a hinge | flex | flex: bent + | 0 … 150 | 14 |
| **foreL/R** | elbow | the forearm turning (radius over ulna) | pron | pron: palm turned down (pronated) +, up − | -85 … 85 | 30 |
| **wristL/R** | fore | the wrist | flex · dev | flex: bent to the palm + | -75 … 80 | 8 |
|  |  |  |  | dev: tipped to the little finger (ulnar) + | -25 … 35 | 0 |
| **handL/R** | wrist | the fingers and thumb, by shape | a named shape | shape: relaxed, open, spread, fist, grip, point | — | relaxed |
| **hipL/R** | root | the hip joint (ball and socket) | flex · abd · rot | flex: thigh forward +, back − | -30 … 130 | 10 |
|  |  |  |  | abd: out to the side + | -30 … 55 | 4 |
|  |  |  |  | rot: turned in (internal) + | -45 … 50 | 0 |
| **kneeL/R** | hip | the knee, a hinge | flex | flex: bent + | 0 … 155 | 4 |
| **ankleL/R** | knee | the ankle and subtalar joint | flex · inv | flex: toe up (dorsiflexed) +, pointed − | -55 … 40 | 0 |
|  |  |  |  | inv: sole turned in (inverted) + | -20 … 35 | 0 |
| **toeL/R** | ankle | the toes at the ball of the foot | up | up: bent up + | -35 … 75 | 0 |

The spine and the look can be posed as a whole:
- `spine: { flex, side, twist }` is shared out between the lower back and the chest as a real back bends: 55% of a forward bend in the lower back, half of a side bend, and a quarter of a twist (most turning happens in the chest).
- `look: { flex, side, twist }` is split evenly between the neck and the head.

Each hand shape gives each finger's bend at its knuckle and its middle joint (radians; index, middle, ring, little), how far the fingers fan apart, and the thumb's swing across the palm. Close up (5 px a unit and more) the four fingers are drawn apart; smaller, as two pairs.

| Shape | Knuckles | Middle joints | Fan | Thumb |
| --- | --- | --- | --- | --- |
| relaxed | 0.35, 0.45, 0.55, 0.65 | 0.45, 0.55, 0.65, 0.75 | 0.05 | 0.35 |
| open | 0.05, 0.05, 0.05, 0.05 | 0.05, 0.05, 0.05, 0.05 | 0.04 | 0.2 |
| spread | 0, 0, 0, 0 | 0, 0, 0, 0 | 0.28 | -0.25 |
| fist | 1.45, 1.5, 1.5, 1.5 | 1.5, 1.55, 1.55, 1.5 | 0 | 0.95 |
| grip | 0.75, 0.8, 0.85, 0.9 | 0.9, 0.95, 1, 1 | 0.04 | 0.55 |
| point | 0, 1.45, 1.5, 1.5 | 0.05, 1.55, 1.55, 1.5 | 0 | 0.85 |

## Landmarks (points on the bones, not joints that turn)

| Point | Where |
| --- | --- |
| pelvis | the root: the middle between the hip joints |
| l5 | the base of the lower back, a little above and behind the hips |
| t12 | the top of the lower back, the base of the chest |
| notch | the sternal notch: the neck's root, where the collarbones meet |
| skull | the base of the skull, the top of the neck: where an animal head is set |
| head, crown | the middle and the top of the (placeholder) head |
| heel, ball, toe (L/R) | the heel, the ball of the foot (where the toes bend), the toe tip |
| knuckles (L/R) | the end of the palm, where the fingers bend |

## Bones and their lengths

Lengths are shares of the body's height, from the standard segment tables (Winter, after Dempster and Drillis & Contini). Each build multiplies them (Hoops: longer limbs). Shown in units, with cm for the Globall body at 1.8 m.

| Bone | From → to | Share of height | globall | kickball | hoops | gridiron | packing | cm (Globall) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| thigh | hip → knee | 0.245 | 5.63 | 5.63 | 6.37 | 5.76 | 5.29 | 44.1 |
| shin | knee → ankle | 0.246 | 5.66 | 5.66 | 6.46 | 5.78 | 5.26 | 44.3 |
| ankle | ankle joint → sole | 0.039 | 0.90 | 0.90 | 0.99 | 0.92 | 0.88 | 7.0 |
| heel | ankle → heel (back) | 0.05 | 1.15 | 1.15 | 1.28 | 1.18 | 1.13 | 9.0 |
| ball | ankle → ball (forward) | 0.094 | 2.16 | 2.16 | 2.40 | 2.21 | 2.12 | 16.9 |
| toes | ball → toe tip | 0.042 | 0.97 | 0.97 | 1.07 | 0.99 | 0.95 | 7.6 |
| hipHalf | pelvis → each hip joint (sideways) | 0.052 | 1.20 | 1.20 | 1.33 | 1.22 | 1.17 | 9.4 |
| lumbar | l5 → t12 | 0.115 | 2.65 | 2.70 | 2.93 | 2.70 | 2.74 | 20.7 |
| chest | t12 → notch | 0.16 | 3.68 | 3.68 | 4.08 | 3.76 | 3.60 | 28.8 |
| neck | notch → skull | 0.052 | 1.20 | 1.20 | 1.33 | 1.22 | 1.17 | 9.4 |
| head | skull → crown (×0.82) | 0.13 | 2.99 | 2.99 | 3.31 | 3.06 | 2.93 | 23.4 |
| clav | notch → shoulder point | 0.098 | 2.25 | 2.25 | 2.50 | 2.58 | 2.21 | 17.6 |
| upper | shoulder → elbow | 0.186 | 4.28 | 4.28 | 4.93 | 4.37 | 4.18 | 33.5 |
| fore | elbow → wrist | 0.146 | 3.36 | 3.36 | 3.87 | 3.43 | 3.28 | 26.3 |
| palm | wrist → knuckles | 0.058 | 1.33 | 1.33 | 1.57 | 1.36 | 1.31 | 10.4 |
| fingers | knuckles → fingertips | 0.05 | 1.15 | 1.15 | 1.38 | 1.18 | 1.13 | 9.0 |

The shoulder joint sits 0.85 units under the end of the collarbone (inside the deltoid). At rest the Globall body has its hip joints 0.55 of the height up, its shoulders 0.81, and its crown 1.00.

## Flesh: widths and muscles, by build

All in units, as radii (half-widths) unless marked across. The trunk's W values are half its breadth side to side; its R values are its depth front to back. Each build overrides only what differs from the base.

| Part | What | globall | kickball | hoops | gridiron | packing |
| --- | --- | --- | --- | --- | --- | --- |
| glute | glutes | **1.18** | 1.12 | 1.12 | **1.3** | 1.12 |
| quad | quads (rectus femoris) | **1.08** | 1 | **0.98** | **1.18** | **1.14** |
| vast | vastus lateralis and medialis | **1** | 0.92 | 0.92 | 0.92 | 0.92 |
| ham | hamstrings | **1** | 0.95 | **0.92** | **1.08** | 0.95 |
| add | adductors | 0.85 | 0.85 | 0.85 | 0.85 | 0.85 |
| thighR | thigh core | 1.02 | 1.02 | **1** | **1.15** | **1.12** |
| kneeR | knee | 0.72 | 0.72 | 0.72 | 0.72 | 0.72 |
| calf | calf (gastrocnemius heads) | **0.9** | 0.82 | **0.78** | 0.82 | 0.82 |
| sol | soleus | 0.7 | 0.7 | 0.7 | 0.7 | 0.7 |
| shinR | shin core | 0.56 | 0.56 | 0.56 | 0.56 | 0.56 |
| ankleR | ankle | 0.42 | 0.42 | 0.42 | 0.42 | 0.42 |
| footR | foot/boot | 0.5 | 0.5 | 0.5 | 0.5 | 0.5 |
| hipW | hips (across, half) | 1.15 | 1.15 | 1.15 | 1.15 | 1.15 |
| waistW | waist (across, half) | 0.82 | **0.95** | 0.82 | **1.1** | **1.05** |
| waistR | waist (depth) | 1.22 | 1.22 | 1.22 | 1.22 | 1.22 |
| ribW | ribs (across, half) | 0.98 | 0.98 | 0.98 | 0.98 | 0.98 |
| ribR | ribs (depth) | 1.48 | 1.48 | 1.48 | 1.48 | 1.48 |
| chestW | chest (across, half) | 1.12 | **1.3** | **1.15** | **1.55** | **1.4** |
| chestR | chest (depth) | 1.56 | **1.6** | 1.56 | **1.75** | **1.68** |
| pec | pecs | 0.82 | 0.82 | 0.82 | 0.82 | 0.82 |
| lat | lats | 0.72 | 0.72 | 0.72 | 0.72 | 0.72 |
| trap | traps | 0.62 | 0.62 | 0.62 | **0.95** | **0.95** |
| abs | abs | 0.85 | 0.85 | 0.85 | 0.85 | 0.85 |
| delt | deltoid | 0.8 | **0.92** | **0.84** | **1.3** | **1** |
| bicep | biceps | 0.6 | **0.7** | 0.6 | 0.6 | **0.8** |
| tricep | triceps | 0.6 | **0.7** | 0.6 | 0.6 | **0.78** |
| upperR | upper arm core | 0.55 | 0.55 | 0.55 | 0.55 | 0.55 |
| elbowR | elbow | 0.46 | 0.46 | 0.46 | 0.46 | 0.46 |
| foreR | forearm | 0.56 | **0.62** | 0.56 | 0.56 | **0.68** |
| wristR | wrist | 0.38 | 0.38 | 0.38 | 0.38 | 0.38 |
| palmR | palm | 0.46 | 0.46 | 0.46 | 0.46 | 0.46 |
| fingerR | fingers | 0.23 | 0.23 | 0.23 | 0.23 | 0.23 |
| neckR | neck | 0.76 | 0.76 | 0.76 | **0.78** | **0.82** |
| headR | placeholder head | 1.45 | 1.45 | 1.45 | 1.45 | 1.45 |

Bold marks a build's own value.

## Squash and stretch

`pose.stretch[bone]` scales a bone's length (lumbar, chest, neck, clav, thighL/R, shinL/R, upperL/R, foreL/R). The flesh on it thins by 1/√k, so the bone reads as keeping its volume.

## Heads

The twelve animals' heads (`js/ui/heads3d.js`: owl, hog, fox, ant, yak, emu, olm, eel, cod, bat, asp, fly) are set on the skull point. Their axes are the head joint's own, so they nod, tip and turn with `neck` and `head`.

Every head holds the same volume: 32 cubic units, counting what its parts fill above the top of the neck (so an emu's or an asp's neck and an olm's nub count as neck, not head). A long, flat head and a tall, round one read as one size. The side-on drawings are scaled to stand as tall as their head in the round. The sheet: `node tools/rig-sheet.mjs out.png heads`.

| Head | Volume at size 1 | Size | Height in the round (units) |
| --- | --- | --- | --- |
| owl | 36.2 | 0.96 | 4.6 |
| hog | 43.2 | 0.90 | 4.3 |
| fox | 36.3 | 0.96 | 5.5 |
| ant | 29.1 | 1.03 | 6.9 |
| yak | 44.5 | 0.90 | 5.6 |
| emu | 7.8 | 1.60 | 8.8 |
| olm | 28.3 | 1.04 | 5.5 |
| eel | 32.5 | 0.99 | 4.4 |
| cod | 33.5 | 0.98 | 4.3 |
| bat | 38.2 | 0.94 | 5.5 |
| asp | 27.0 | 1.06 | 5.6 |
| fly | 29.3 | 1.03 | 5.8 |

## Simplifications, for review

- **The spine is two pieces** (lower back and chest), plus the neck and head. There are no separate vertebrae: a bend is shared between the two pieces.
- **No separate shoulder blade.** The collarbone (`clav`) carries the whole shoulder girdle, raising and bringing it forward. Raising the arm above the shoulder does not yet lift the girdle by itself; it has to be posed. A real shoulder does this automatically: about 1° of shoulder-blade turn for every 2° of arm raise.
- **The knee is a pure hinge,** with no turn of the shin. The elbow is a hinge plus the forearm's turn.
- **The foot is one piece plus the toes,** bending at the ball. There is no midfoot.
- **The fingers are shapes** (per-finger bends, fan and thumb), not posed joint by joint.
- **The pelvis is rigid.** A hip drop is the root's roll.
- **Ranges are per axis,** not coupled. In a real body, how far the hip flexes depends on the knee (the hamstrings stop a straight-legged kick sooner); the rig doesn't model that yet.
- **The trunk's flesh** is rows of rounded sections along the two spine pieces, so the waist bends and twists between the ribs and the hips.

