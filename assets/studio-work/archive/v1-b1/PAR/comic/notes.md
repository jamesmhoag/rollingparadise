# Splash Studio, PAR (Paradise Bears), batch 1

**Palette:** p grape `#7b3bf2` (bear fur, splash, shadows), s sunflower `#ffc81f` (muzzle, pads, P), a cherry `#ff3d6a` (tongue, burst, stripes, drop shadows), w white `#ffffff` (highlights, eyes, teeth only), k black `#15101d` (the 10 px outline). That is three candy colours plus black, as the brief says, with white kept for highlights.
Why grape: "Royal Paradise Field" made the bear royal purple. Sunflower stands for the resort sun and cherry for the casino neon. We did not use the club's colours.

## Broad pass (ideas.svg)
There are 9 directions for each kind, 36 in all (A1–A9, T1–T9, S1–S9, D1–D9).

## Internal review
**Action**
- **A1 (big-mouth whoop) goes forward.** It is face on and close up, with one trait hugely exaggerated: the jaw drops to the chest. It reads as joy, not menace. We gave it the raised paws from A3, in a symmetric "roar pose" (palms out), so the bear is doing something.
- A3 (giant swipe paw) is folded into A1. On its own the paw hides the face.
- A2 (profile charge) dies. Splash draws face on, and the side view loses the personality.
- A4 (football chomp) dies. The ball takes over the mouth, which is the trait we want to exaggerate.
- A5 (paper hoop) dies. It is too close to the burst and adds no meaning.
- A6 (cannonball) dies. The water needs a fourth candy colour.
- A7 (cheer) dies. The paws cover the mouth.
- A8 (chest thump) dies. It reads static, like a portrait.
- A9 (dice wall) dies. The prop is cluttered, and the casino theme belongs in the letter marks.

**Theme**
- **T1 (pool-float P) goes forward.** "Fat, inflated cartoon letters" become literally an inflatable from the resort pool. This is the most Splash idea on the sheet, and it stays a letter.
- T2 (palm) dies because it does not read as a P below 128 px.
- T3 (dice) dies because it is blocky and looks like heraldry or a grid, not puffy.
- T4 (sun) dies because the sun competes with the letter.
- T5 (chip) is too close to the subject idea of "something in the counter".
- T6 (crown) dies because a crown on a letter is a picture stuck on, and leans toward heraldry.
- T7 (slot reel) dies because it is too small to read.
- T8 (wave) dies because it needs blue.
- T9 (parasol) dies because it is thin.

**Subject**
- **S1 (head P) goes forward.** The letter becomes the bear. The ears sit on the two top corners and the counter is the roaring mouth, so the letter's own hole carries the action. Nothing is stuck on.
- S9 is the same idea with a smile, and is weaker.
- S2 (paw) is a strong second, but the counter is lost.
- S3 (sitting bear) is ambiguous: it reads as a "b" or a "9".
- S4 (paw-print counter) is a picture inside the letter.
- S5 (snout) only works in profile, against the face-on brief.
- S6 (waving) dies because it is thin.
- S7 (claws) dies because it is thin and menacing.
- S8 (cub hugging the stem) is a sticker on a letter.

**Dual**
- **D1 (pool-float pair) goes forward.** It uses the theme technique, keeps the set coherent with T1, and both letters stay legible.
- D2 (bear-ear B) dies because the B stops being a B.
- D3 (stacked) dies because the little P is lost at 48 px.
- D4 (ligature) dies because the shared stem confuses the read.
- D5 (on a die) dies because it is a badge, too close to heraldry.
- D6 and D9 (splat and sun) are kept only as the idea of a background, which went to the theme mark instead.
- D7 (paw-B) dies because it is a picture stuck on.
- D8 (belly B) dies because it is a figure, not letters.

## Refinement
All four marks are built by a script on the 512 grid. Shapes are drawn as cubic Béziers or stroke skeletons. Symmetric forms are mirrored on x=256. The 10 px black keyline is drawn as an offset shape, with round joins, behind every part.

- **Letters:** each letter is a skeleton (stem plus arcs) buffered to a fat stroke. The inside corners are filled with a 14–24 px round so they look inflated, not stroked. The drop shadow is a solid extrusion 16–20 px down and to the right, with its own outline.
- **Highlights:** each big form gets exactly one white highlight. It is cut as an inset crescent along the form's top-left edge, so the light is consistent across the set.
- **Tilt:** every mark is tilted 6–8°, so the set is off-kilter but stable.

## Iteration log
**Round 1, theme (p1).** The first P had a stroke of 116 against a bowl radius of 92, so the counter was a slot and the letter read as a blob or a "C". Five radial stripes made a pie, and the stem bands ran up into the bowl.
- Redrawn with stroke 94 and bowl radius 92, giving a counter of about 100×86.
- Cut to two bowl stripes and one wrapped band on the stem. The band is built upright and tilted with the letter, so it follows the cylinder.
- The highlight was shortened from a long L to a hook at the corner.

**Round 2, action.** The first head was a flat-topped box, the ears were hidden, the cheek tufts were tiny notches that looked like render faults, the claws were spiky "teeth", the bust had a hard flat bottom, and the muzzle highlight was a squiggle.
- Redrawn with a domed head, two bold softened cheek tufts per side, and larger ears placed outward with sunflower inner ears.
- The claws became short rounded nubs, the body got a rounded chest bottom, and the muzzle highlight was removed.
- Paw highlights were moved to the mitt edge.

**Round 3, subject.** The ears were merged into the letter, so the inner ears read as dots. The eyes were too small for Splash, a big empty purple area sat under the mouth, and the highlight was a straight stick.
- The ears are now separate outlined forms behind the letter.
- The eyes are bigger (44×56).
- The sunflower muzzle extends down as a chin ring to fill the dead area.
- The highlight is a thicker corner hook.

**Round 4, dual.** First, plain bubble P+B, which read as a font. We tried a weave patch, and it made a hard-edged rectangle. We removed it, because neither counter is wide enough for a real link.
- Redrawn as the pool-float pair. The first stripe pass was far too busy (five wedges and a band on the B), so it was cut to one wedge per bowl.
- The B's upper counter was enlarged (the middle moved to y=226) so the B holds at 48 px.

**Round 5, theme (p3/p4).** At 48 and 24 px the spiky grape burst made the silhouette noisy, and it repeated the action mark's burst.
- Replaced with a round, lobed water splat sitting behind the P, with two detached drops. Fewer, larger drops keep the outline cleaner.

## Art direction round
The art director's notes, and what we changed. Previewed as p5. The old generators are kept as *_v1.py in the scratch folder.

- **Action: the burst read as a mane or spiky hair, and the paws read as surrender.**
  - **Burst:** dropped completely. Without it, the cheek tufts read as fur again.
  - **Swipe:** the right arm now rakes up and out from the shoulder. The paw is enlarged (1.3×), with big white claws angled toward the swipe.
  - **Streaks:** three tapered cherry streaks, each with its own outline, follow arcs about the shoulder pivot, so the motion reads as one swing.
  - **Other paw:** pulled back low and turned to show its back and claws, a wind-up rather than a raised palm.
  - **Fixes on the way:**
    - The first try put the paw over the right eye, so the paw was moved out to the side to clear the face.
    - The first streaks hung off the paw like a cape. They were re-aimed along the swing arc.
    - A stray highlight crumb on the rotated paw was filtered out.
  - **Result:** the mark is wider and shorter than before. It still reads at 48 px, and at 24 px it reads as a bear head with a red swipe.
- **Subject P:** kept unchanged.
- **Theme P: the splash swallowed the letter at 24 px, and the stripes read as a pie chart.**
  - **Splash:** the big splat behind the letter is gone. In its place is a low landing splash under the float: a flat pool ellipse with four crown lobes and three tear-shaped drops thrown sideways. It sits entirely below the bowl, so the P's silhouette is clean from the top to the stem.
  - **Stripes:** the wedges are gone. The bowl now has one constant-width seam band, and the stem has one band wrapped round it. They read as the seams of an inflatable, not slices.
  - **Fixes on the way:** the first band pass sat where the bowl meets the stem and made a spike, so it was lowered onto the stem. The first drops had their tails pointing outward, so they were flipped to trail back toward the splash.
  - **Result:** at 24 px the theme mark now reads as a yellow P.
- **Dual: it repeated the pool-float technique.** Redrawn with the subject in it. The bear peeks over the top of its own initials and hugs them, with its paws gripping the outside edges of the P and the B. Its pupils look down at the letters. This makes four distinct ideas: the roar and swipe, the float, the letter as the head, and the bear hugging its letters.
  - **First pass:** the P covered the B, and the right paw hid the B's waist, so the B read as a D. The eyes were cut off by the letters.
  - **Second pass:** the letters were set side by side with almost no overlap, the eyes were lifted fully above the letters, and the paws were moved to grip the outer edges below the P's bowl and beside the B's lower bowl.
  - **Third pass:** the counters had closed up, and the B's upper counter was gone. The strokes were thinned from 88 to 66 and the corner fill reduced, which opened both of the B's counters and the P's counter. The black drop shadow was cut to 10/12 px so it stops filling the counters.
  - **Letter colours:** the letters stay sunflower and cherry, outlined in black, against the grape bear.

## What we are unsure of
- The action mark is now landscape: the swipe streaks widen it, so the head is smaller at 24 px than before.
- In the dual, the bear's head shows through the P's counter, along with a piece of the head's outline. It reads as "behind", but it is the busiest counter in the set.
