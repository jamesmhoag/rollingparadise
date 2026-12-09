# Tubeworks — Paradise Bears (PAR), batch 1

Subject: bear. Town: Paradise (Royal Paradise Field, the Rolling Paradise casino resort).

## Palette

Two tubes on night, plus each tube's glow and the white core:

| key | hex | role |
| --- | --- | --- |
| k | `#0c0a24` | night: the backboard plate |
| p | `#ffb43a` | amber tube: the bear and the letters' main glass |
| s | `#ff3d9a` | hot-pink tube: accents (the roar, the eye, the pips, the B) |
| a | `#6e4310` | amber glow: the halo behind every amber tube |
| e | `#6a1646` | pink glow: the halo behind every pink tube |
| w | `#fff5e4` | the hot white core down the middle of every tube |

Why amber and pink: amber is a bear's colour bent into glass, so the animal reads warm and honest. Pink is the resort:
a casino strip at night, the sunset over the pool. Cyan was tried in my head and dropped. Amber against cyan reads
"sports bar"; amber against pink reads "Paradise".

## How every line is made (the sign-maker's rules)

- Every line is a tube of one width: 18 px of glass (half-width 9), a 5 px white core, and a 38 px glow halo behind
  it, all three drawn as filled offset outlines of one centreline (generator in the studio scratch folder). There
  are no strokes in the files.
- Tubes end in round electrode ends. Where a tube turns a sharp corner (a fang, the nose), the glass is drawn as
  two runs meeting under round caps, so every corner is a rounded bend like real glass. No hard facets.
- Every gentle bend is kept at a radius of 19 px or more (the generator flags any tighter bend), so halos never
  pinch.
- Paint order is per tube (halo, glass, core), so a later tube's halo dims an earlier one where they cross, the way
  a front tube shades the back one on a real sign. The dual uses this for a true over/under weave.
- Every mark sits on a night backboard (a circle for the head, rounded rectangles for the letters), and no mark
  uses more than five separate tubes.

## Broad pass (ideas.svg)

35 roughs: 9 action, 9 theme, 8 subject, 8 dual (numbered per row).

## Internal review

### Action
- **A1, profile roar, jaws as a separate pink bend: GOES FORWARD.** The profile is the only view where a bear in
  outline cannot be taken for another animal: the round ear, the shoulder hump and the long, dished snout are all
  on the silhouette line, so one bend of glass carries them. The open mouth in a second colour is the action and the
  focal point.
- A2, head-on roar: dies. In outline, a bear head-on is a circle with two round ears, which reads as a teddy or a
  mouse. Symmetry also tames the roar.
- A3, swipe with three claw tubes: dies as the lead, because the claws eat three of the five tubes and the head
  is lost. Kept in mind for a secondary.
- A4, charge with the head low: dies. It is a full-body read, and the brief says get close.
- A5, snout-only: dies. Too close, and it reads as a crocodile.
- A6, roar with breath arcs: dies. The arcs are a cartoon sound effect and crowd the plate edge. The open jaw
  already says "roar".
- A7, bear over a sunset: dies. It is a theme picture, not action.
- A8, three-quarter snarl: dies. Three-quarter needs overlapping contours, which in monoline neon turn into a knot.
- A9, bust in a dice frame: dies. The frame is a badge, which the backboard already is.

### Theme
- **T1, die bowl with three pips, rolled: GOES FORWARD.** The resort is called *Rolling* Paradise, so the die is
  the most specific object in the town's world. The P's bowl becomes a die's face with no help, the stem and die are
  one continuous tube, and the pips are three dots of pink glass. It is legible at 24 px.
- T2, palm trunk with a sunset bowl: goes forward as the alternate (see the iteration log, where it died).
- T3, chip counter: dies. A circle inside a round bowl reads as an "O" stuck on, not as built from the theme.
- T4, crown: dies. Royal is a word in the stadium name, but a crown on a letter is generic and sits on top of the
  P instead of being built into it.
- T5, motel arrow: dies. It is a lovely sign trope, but it makes a wide mark whose arrow fights the P.
- T6, wave foot: dies. Paradise has no water in its story.
- T7, roulette bowl: dies. The cross in the counter reads as a crosshair.
- T8, sun rays: dies. Loose dashes, too many tubes.
- T9, one-tube script P: dies. The script loses the P at TV size; it is kept for a later batch.

### Subject
- **S1, the bowl is the bear's head in profile: GOES FORWARD.** One tube goes up the stem, over the ear, along the
  brow and the snout, round the nose and back along the jaw to the stem. The head is the bowl's own bend, not a
  picture added on, which is exactly the brief's "the subject's part is one continuous bend of the letter".
- S2, the bowl is the ear: dies. It reads as a plain P with a dot.
- S3, a claw-slash stem: dies. It reads as a P with a double stem. The claws are weak without the paw.
- S4, a paw print in the counter: dies, because it is a picture stuck on (forbidden).
- S5, the P as a standing bear: dies. Too figurative, and the stem becomes a leg nobody reads.
- S6, the bowl as open jaws: dies. It repeats the action mark's idea and breaks the bowl.
- S7, claw stem with a pad bowl: dies. The hook foot reads as a J.
- S8, fang terminal: dies. The fang at the foot reads as an arrow.

### Dual
- **D1, a woven P over and under B, with a twinkle: GOES FORWARD.** Neon is a medium where crossing glass is the
  craft itself. The over/under weave (B over the P's bowl at the top, the P's bowl over B's stem below) locks the two
  letters into one mark the way a monogram should. The two tube colours separate the letters at every size.
- D2, a shared stem: dies. The reversed bowl reads as a "d".
- D3, stacked: dies. It makes a tall, thin mark with no lock.
- D4, script Pb: dies. A lower-case b, and the pair is not legible.
- D5, a bear-belly B: dies. Two subject tricks in one set are too many, and the B goes lumpy.
- D6, PB in a die: dies. It duplicates the theme, and the frame is a badge.
- D7, mirrored BP: dies. PB is the natural order (Paradise + Bears).
- D8, palm swash: dies. The swash reads as an arch over the letters.

## Refinement

All four were drawn at 512 by a generator (centrelines as cubic Béziers in absolute coordinates; the glass, halo
and core are offset outlines). Head geometry was planned on a grid: the ear centre at about (220,110), the brow at
(330,150), the nose at (450,185), and the gape at (300,276).

- **Action:** five tubes: the amber top line (back, hump, nape, ear, skull, stop, snout bridge, nose), the pink
  jaw (the upper fang up to the lip, back along the gum to the gape, out along the lower jaw, the lower fang up),
  the amber chin and chest, the amber cheek line, and the pink eye. The whole head is rotated 6° nose-up for the
  roar. It sits on a 236 px circle.
- **Theme:** one amber tube (the stem up into a rounded square bowl, ending short of the stem), and three pink pips
  on the diagonal. The whole sign is rolled −7°.
- **Subject:** one amber tube, and the pink eye.
- **Dual:** the amber P, the pink B as one closed bend, a patch of the P's lower bowl redrawn over B's stem for the
  weave, and an amber four-point twinkle.

## Iteration pass log

**Action**
1. *First draw:* a long single outline including the jaws, with fangs as V-notches. *Seen:* the mouth was cramped
   (lower and upper jaw lines 30 px apart, so their halos fused). The ear was a tiny bump, and the forehead was flat,
   which read wolf or dog. A wiggly "ruff" line read as a squiggle, and a loose shoulder line meant nothing. *Changed:*
   I split the mouth into its own pink tube, opened the jaw to about 100 px at the fangs, and rebuilt the ear and the
   dome.
2. *Second:* the hump was missing, and the zig-zag fangs read as a lightning bolt or a "Z". *Changed:* I added the
   grizzly hump to the back line (ear → nape dip → hump → back) and made the ear a full rounded lobe.
3. *Third:* the hump and ear now read "bear" at 128. The fangs were still a W-zigzag. *Changed:* I redrew the mouth
   as one bend whose ends are the fangs: the tube starts at the upper fang tip, goes up to the lip, back to the gape,
   out the jaw, and up into the lower fang tip. The round electrode ends become the fang points. That is far
   cleaner, and it is the "fewest continuous bends" rule in action.
4. *Fourth:* the fang tips nearly met (it read as a bite, not a roar), and the chin tube ran into the lower fang.
   *Changed:* I dropped the lower jaw by 16 px and moved the chin down and left to leave a sign-maker's gap.
5. *Fifth:* I tried giving the cheek line a fur tuft. It read as a bent knee or a "Z" leg, so I reverted to the
   clean cheek arc, which reads as the jaw muscle against the neck.
   *At 48 and TV:* the circle, hump, ear and the pink V of the mouth survive. At 24 the mark is a dark disc with an
   amber curl and a pink flash, which is acceptable for neon.

**Theme**
1. *First draw (T2, palm and sun):* a palm-trunk stem with two fronds, a pink D-bowl and two sunset bands. *Seen:* the
   bands read as an "=" sign ("P="), and the fronds read as a hook.
2. *Second:* a full sun circle behind the trunk, with chord bands and a frond arch over the top. *Seen:* the frond
   arch plus the trunk made a **T** at 128 px. This was fatal.
3. *Third:* the trunk rolls over into a frond, plus a V of two more fronds swept left. *Seen:* it read as a cane,
   or claws, and the sun bowl attached halfway down the stem read as "þ". The palm needs more glass than five tubes
   allow while the letter still has to read. **The palm and sun direction died here.**
4. *Fourth (T1, the die):* one bend for the stem and a rounded-square bowl (corner radius 52, well above the halo
   limit), with three pips, rolled −7°. *Seen:* it is an instant P and an instant die, and both read at 24 px.
   The pips were small and ring-like (the core was too thin relative to the dot).
5. *Fifth:* I raised the pips to a 32 px dot with a 12 px core, so that they read as lit dots and not donuts.

**Subject**
1. *First draw:* a straight stem, and a bowl as a long horizontal bear head. *Seen:* at 128 it read as a
   **pennant on a flagpole**. The bowl was too long and pointed, and it was attached high.
2. *Second:* the head is tipped snout-down about 25°. The crown is a full dome from the ear to the brow, the snout
   drops to a round nose at the bowl's lower right, and the jaw sweeps back to the stem at y≈312. *Seen:* the bowl
   is now round enough to be a P's bowl first, and a bear's head second (ear, dome, snout, nose, eye). It holds at
   48 and on the TV.
   *Considered and rejected:* a claw flick at the foot of the stem (it read as an "L" serif), and a pink mouth line
   (it cluttered the counter).

**Dual**
1. *First draw:* P and B the same height and offset. *Seen:* the B's top bar ran along the P's bowl top for about
   50 px. That is a tangent, and it was the worst flaw of the round.
2. *Second:* the B was dropped about 70 px so the two letters cross at clean angles, and a twinkle was added. The
   first patch for the over/under was a straight segment, but the crossing is on the bowl's curve, so it showed as a
   stub.
3. *Third:* the patch is now cut from the P's own sampled centreline, so it follows the curve. *Seen:* the patch's
   glass caps broke the white core (dark nicks either side of the crossing).
4. *Fourth:* the patch's core was drawn longer than its glass, which removes the seams. The weave is now clean: the
   B passes over the P at the top and under it below. At 48 and on the TV, "PB" reads clearly, helped by the two
   colours.

## Unsure

- The dark glow inks (a, e) are deliberately dim. On the TV's four-tone screen they fall into the plate tone. That is
  correct for neon, but it means small sizes are carried by the glass alone.
- The theme die is my own reading of "Rolling Paradise" (casino over beach). If the owner wants Paradise to mean
  palms and sun, T2 is documented above, but it did not survive as a letter.

## Art direction round

The art director's review: keep the theme die and the dual weave (the twinkle stays: it balances the empty corner
and is the only casino wink in the pair). The action is too sparse: the jaw is a pink arrowhead, and the cheek and
chest lines are stray strokes. The subject reads as a flag on a pole. Both were redrawn from scratch.

**Action: redrawn**
1. *New structure:* the whole head is now **one continuous amber tube** that closes most of the silhouette: the
   back of the neck, a round ear lobe, the skull dome, the brow, the stop, a heavy snout bridge, the nose bulb, the
   upper lip rolling under, the upper gum back to the gape, the lower gum out to the front, a round chin, under the
   jaw, and down the throat. Only the neck is left open. A short amber curl inside the ear gives it depth. The eye is
   a pink slit under the brow. The stray cheek and chest tubes are gone. The head is rotated 12° nose-up for the roar
   and scaled to fill the circle: every centreline is within 210 of the centre, against a 213 limit.
2. *Fangs as short tubes:* the first placement put them at mid-mouth, where the wedge is too narrow. They collided
   with each other and sat on top of the gum lines. *Changed:* I opened the jaw to about 57° at the gape, moved the
   fangs forward to the widest part of the mouth, and computed each one from its own gum line (it stands along the
   inward normal). I also drew them *before* the head, so each fang's root tucks under the gum's glow and the tooth
   seems to grow out of it. Lengths are 40 (upper) and 34 (lower).
3. *Seen at 128 and 48:* a round-eared, hump-necked head with a heavy snout and a wide-open jaw, with two pink
   teeth. It reads as a bear at a glance, and the TV pixels keep the ear, snout and gape. I accepted a slightly thin
   lower jaw as the price of one continuous tube.

**Subject: redrawn (the head face-on, so it has two ears)**
1. *New structure:* one amber tube goes up the stem and rolls straight into the **left ear**, across the crown,
   round the **right ear**, down the cheek, under the chin, and back toward the stem. The bowl *is* the bear's face
   outline. Inside are two pink slanted eye slits, a big amber nose dot, and a pink roaring mouth (an open loop with
   the upper lip pulled up under the nose). That is five tubes.
2. *First render:* the eyes were curved arcs and the mouth was a flat-topped D. Together they read as a grinning
   teddy, which was wrong for the club. *Changed:* I made the eyes straight slashes angled down to the nose (a
   scowl) and gave the mouth a peaked upper lip.
3. *Second render:* the mouth sat on the chin tube and the nose dot was too small. *Changed:* I lowered the chin by
   16, enlarged the nose dot (36 px of glass), raised the eyes and mouth, and kept at least 20 px of dark between
   the inner tubes and the outline.
4. *Seen at 128, 48 and on the TV:* a P (the stem plus a round bowl) and a bear (two ears, a scowl, a nose and an
   open mouth), both at once. The flag reading is gone, because the bowl is now as tall as it is wide and has ears.
   The rejected alternative (the stem as an arm with a claw tube) would have spent tubes on the stem and left the
   bowl blank.

**Theme and dual:** unchanged.
