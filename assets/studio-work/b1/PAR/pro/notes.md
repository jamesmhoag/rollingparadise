# Proline · PAR (Paradise Bears) · batch 1

Palette: **p** `#11808e` lagoon teal · **a** `#ff7020` blaze orange (the hot accent: sunset, eyes, tongue, pad, rake edges) · **w** `#ffffff` · **k** `#0b0d10` (the keyline).
That is two colours plus black and white, as the brief allows. The resort is read as a lagoon by day and a sunset by night. The accent covers between 1.7% (action) and 9.3% (subject) of a mark's area, inside the 15% cap.
Every mark has one 12 px black keyline. It is a mitred offset painted behind the art, so the outer corners cut to points. Every letter is sheared 12°.

## Broad pass (ideas.svg)
The sheet has 8 action roughs, 9 theme roughs, 8 subject roughs and 8 dual roughs.

## Internal review

### Action
- **1 Head-on roar + paw swipe in the foreground: FORWARD.** It is the only direction that gives the brief both things at once: an aggressive face (narrowed eyes, hard brow, fangs) and the weapon thrust at the viewer. The paw on the lower left against the head leaning right gives the asymmetric diagonal.
- 2 Profile charge: dies. It is a side-on body read, which the assignment forbids, and the weapon is hidden.
- 3 The paw dominates and the head is small: dies. At 48 px the head is lost and the mark reads as a hand.
- 4 Worm's-eye jaws: dies. It is all mouth with no bear cues (ears, muzzle), and the silhouette is a box, too close to a badge.
- 5 Bursting through claw tears: dies. The tears read as a frame or badge, and they spend the three interior cuts on the background instead of the subject.
- 6 Profile roar, head thrown back: dies. The aggression points up and away instead of at the viewer.
- 7 Biting a ball: dies. It borrows the sport instead of the bear's own weapon, and it softens toward mascot-cute.
- 8 Head-down bull charge: kept as a fallback. It is strong at 24 px, but it has no weapon thrust forward and the speed lines are decoration.

### Theme (P)
- **1 Sunset P: FORWARD.** Paradise is a resort town, and a sun sinking into horizon bands is its truest image. The bands double as Proline speed cuts, and the sun can live in the counter so the letter stays pure.
- 2 Die-block P: dies. It is clever for "Rolling", but the extruded die faces fight the shear, and the pips plus the counter go over the three-cut limit.
- 3 Palm P: dies. The fronds are fussy, organic decoration and vanish at 48 px.
- 4 Crown P: dies. The crown is stuck on top, which makes it a picture on a letter. (The knuckle notches of the subject P give a quiet crown echo instead.)
- 5 Chip P: dies. It is a roundel, and that is a badge.
- 6 Neon P: dies. It is another studio's language (outline tubes).
- 7 Card-diamond counter: dies. It reads as a playing-card cliché and is too small to carry.
- 8 Roulette counter: dies. Its ten wedges are illegible below 128 px.
- 9 Lagoon-wave base: dies. It is a ground strip under the letter, which makes it a badge base.

### Subject (P)
- **1 Claw stem + paw bowl: FORWARD.** It follows the brief literally: the weapon is the stroke of the letter. The paw takes the bowl naturally.
- 2 Fang stem: kept as the alternative. It is as strong as idea 1, but the jaw-bowl needs teeth in the counter, and that adds cuts.
- 3 P with a bear head, 5 ear + eye P, 6 paw-print P: all die. Each is a letter with a picture stuck on it, which the assignment forbids.
- 4 Three claw rakes making the P: dies. The stem reads as three thin lines, and the bowl goes vague at 48 px.
- 7 Charging-bear-back P: dies. It reads as a bear first and a P only by luck.
- 8 Fanged counter: dies. The teeth pack into a small counter and turn to noise at 48 px.

### Dual (PB)
- **1 P over B with claw rakes: FORWARD.** It has the falling diagonal and negative-space slashes, which is the Proline signature, and the subject arrives as the bear's mark rather than as a drawing.
- 2 Shared claw stem: dies. Two bowls on one side of a stem read as "B" alone.
- 3 Plain stack: dies. It has no idea in it.
- 4 B on a block: dies. The block is a badge.
- 5 Paw-toe bowls: dies. It is too cute (rounded) for Proline.
- 6 BP order: dies. The town letter belongs first, and B in front buries the P.
- 7 Sunset stripes on both: dies. It repeats the theme mark.
- 8 P knocked out of B: dies. A knockout P loses its stem at small sizes.

## Refinement
- All marks are built in Python from cubic Béziers and polygons. Unions and differences are done with shapely, and the output is flattened to absolute paths.
- The letters are drawn upright on a 382 px cap height (stem 92–100, thinner horizontals 54–64) and then sheared 12° about the baseline. Feet are cut to points, and outer corners are chamfered (bevelled terminals).
- The bear head is drawn as a left half, mirrored, and then rotated 12° so it leans forward. Lighting comes from the upper left: on the letters the lit edge is a white blade, and on the claws the shadow is a black facet.
- **Interior cuts.** Theme has 3 (the sunset bands). Dual has 3 (the claw rakes). Action and subject have none. Letter counters are not counted as cuts.

## Iteration pass log
**Theme**
- r1: The sun sat in a squat D counter, and two thin stripes crossed the whole stem. At 128 px the stripes read as glitches, and the sun read as a half-moon.
- r2: I added a diagonal slash to free the bowl from the stem. It read as a crack with no keyline, so I removed it.
- r3: The counter became a round well with a black ring, and the sun fills it. The bands are cut inside the sun only, widening downward. I added a white blade along the stem's lit face.
- r4: Under the shear the sheared circle had become an egg, so the sun is now drawn as a true circle after the shear. The bowl's top-right curve became two facets.
- r5: The sun grew from r64 to r70 so the sunset reads at 48 px.

**Subject**
- r1: The claw stem was too thin. A second, short claw under the bowl made the letter read as an "m" or a rake, and the top knuckles looked like a cloud.
- r2: The second claw is gone. The claw now has full stem weight. The paw overlaps the claw's root with fur tufts. The knuckles became two shallow V notches.
- r3: The claw bellied out and hooked far left, so it read as a scythe. I straightened it: full width down to about 300, then a taper to a hooked point just left of the stem line.
- r4: The black shadow facet halved the claw and merged with the keyline. It is now a narrow inner sliver with a white rim outside it.

**Dual**
- r1: The B was white and interlocked through the P's counter. It read as "AB" or "R3", and the white cuts were invisible on light grounds.
- r2: Both letters became teal. The B's stem moved out of the P's counter, and the interlock was dropped for a clean overlap (P in front, P high, B low).
- r3: The rakes ran parallel to the B's sheared edge, so they shredded the edge instead of slashing the letter. I re-angled them to about 45°.
- r4: The rakes blew open the hollow counters. The counters are now filled black so each rake stays one continuous tear.
- r5: I shortened and spaced the rakes so they stay inside the B's outline and leave its foot intact.

**Palette**
- In the TV preview, teal `#0d6f7c` and black fell into the same green tone, and the first orange matched the teal. I lifted the teal to `#11808e` and the orange to `#ff7020`, and now all four inks hold apart on TV.

**Action**
- r1: The paw read as a mitten with finger-like claws. A big black cheek and shoulder shadow ate the right-side ruff, and black covered 40% of the mark.
- r2: I rebuilt the paw (a palm plus four toe blocks, with black V notches between them), made the ears angular, and replaced the cheek shadow with a chevron under the jaw that separates the head from the body.
- r3: The keylines of the claws and toes merged into a black mass. The claws now sit behind the toes, coming out of the fur, and they are 1.35× larger and hooked.
- r4: I dropped the shoulder band, narrowed the paw's shadow facet, and raised the lean from 9° to 12°.

## Open doubts
- **Action.** The forehead and right shoulder are broad flat teal. One more facet could help, but every one I tried added noise at 48 px.
- **Subject and theme counters.** Both use an orange-filled counter inside a black ring. That gives the set one language, but a reviewer may find it repetitive.
- **Dual, black counters.** On a dark ground the filled black counters read as holes, which is fine. On a light ground they are heavier than open counters would be.

## Art direction round
The art director's notes came in, and I did one more pass, looked at the previews again, and re-ran the check.

- **Theme P.** The art director called it pro-grade. I left it unchanged.
- **Dual.**
  - *The note:* the black counters felt heavy.
  - *Counters:* I knocked them back out to show the background, with inner keylines, in both the P and the B. The black did not read better: the open counters are lighter and make the B more legible at 48 px.
  - *Rakes, first try:* I kept the r5 rakes, but they then had to stop at the lower counter, and what was left were slivers along the B's right edge. They were too weak.
  - *Rakes, redraw:* the rakes now fall at a shallow 20°, as three long tears across the whole lower bowl (stem, counter, right side), with fragments under 300 px² dropped. The counter interrupts each rake cleanly, which reads as claws dragged across a letter. The orange edges stay. At 48 px it still reads PB, and the rakes read as three bands.
- **Action** (rebuilt).
  - *The note:* the face was muddled, the paw crowded the jaw, and the facets did not describe a bear's head.
  - *Head:* it is now big and centred, drawn at 1.0× instead of 0.92×, and leans 10°.
  - *Clear planes:*
    - The brow is a hard bar that falls to the bridge, with the orange eye slit under it.
    - The teal bridge runs down between the brows.
    - The white muzzle plane is narrow at the bridge and flares to the corners of the mouth.
    - The nose is a distinct black pad sitting inside the white, with a small white glint and a philtrum notch.
    - The open black jaw has upper and lower fangs, a tooth row and an orange tongue.
    - A black chevron under the chin separates the jaw from the body.
    - Two cheekbone creases split the front of the face from its side planes.
  - *Paw:* it moved lower and further out to the left (it now sits at the lower left, tilted −36°), so the four hooked claws make their own silhouette against the ground and no longer cross the face.
  - *Fixes:* the paw's keyline had been clipped at the old frame edge, so the outer claws had no keyline on their left. I fixed that. I also lowered the shoulders to fit under the larger head.
  - *Check:* at 48 px and on the TV pixels, the paw and claws read on their own to the left, and the face (eyes, muzzle, open mouth) reads in the centre.
- **Subject P** (rebuilt).
  - *The note:* the claw stem read as a feather or quill.
  - *Claw:* it is now a thick crescent: about 110 px wide at the root and curved along its whole length (convex back, concave belly), hooking to a point at the baseline. It is ivory-white with the keyline, and its root comes out from under fur tufts. The shadow facet is now a narrow sliver along the back, so the claw reads as one solid ivory hook instead of a split one.
  - *Pads:* the knuckle notches are gone. Four orange toe pads sit along the top edge of the bowl, each under its own bump in the silhouette and ringed in black. The main pad (the counter) grew from 138×116 to 156×120.
  - *Accent:* orange is 13.5% of the mark. I shrank the toe pads once to keep it under the 15% cap.
- `set.json` "about" is updated for action, subject and dual.
