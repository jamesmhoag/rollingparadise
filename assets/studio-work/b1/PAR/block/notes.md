# Blockhaus · PAR Paradise Bears · batch 1 — review and iteration

The style sheet (`style.svg`) came first. It sets the mood as clever, blunt, heavyweight and house-red. The palette is signal red (p), one shadow red (s), a near-black keyline (k), off-white for teeth, claws and chip spots only (w), and ochre as a rare accent (a). Light comes from the upper left. Each mass has one shadow value: the part of the shape that is left when you nudge the shape toward the light. The set has one 9 px outer keyline with round joins. Letters are a monoline geometric grotesk (stroke 62 at 400 tall) with D-bowls and flat terminals. Scripts live in the scratchpad (`geo.py` is the Bézier and boolean kit; `bear.py` holds the shared head; then `action.py`, `head.py`, `letters.py`, `subject.py`, `style.py` and `ideas.py`).

## Internal review of the broad pass (`ideas.svg`)

**Action**
1. Flying charge — **lives**. Hump high, head low, all four legs at full stretch. It is the most "bear at full energy" read, and the side-leaning gallop keeps the hump, which is what makes it a grizzly.
2. Rearing swipe — dies. It reads as a generic standing mascot and loses the hump.
3. Head-on charge — dies. It is risky foreshortening, and at 24 px it turns into a robot face (a Blockhaus pitfall).
4. Through a chip ring — dies. The badge does the work and the bear becomes clip-art.
5. Claw slashes as negative space — parked. The slashes cost the silhouette.
6. Batting a die — dies. The humour is off-register for a primary mark. Kept as a merch idea.
7. Diagonal pounce — close second. It loses the ground plane and reads as falling.
8. Reversed roundel — dies. The roundel adds a container we do not need.

**Head**
1. Profile roar with the hump — **lives**. It is the same skull as the action bear, so the two read as one character.
2. Head-on built from circles — dies. It is a teddy or robot face, which is too cute.
3. Three-quarter snarl — parked. It needs more planes than a flat-plus-one-shadow system can carry cleanly.
4. Chip head — dies. It is a gimmick.
5. Stoic closed mouth — dies. The silhouette is too weak.
6. Slashed face — dies. It is clutter.
7. Hex-cropped bust — dies. It is a container again.
8. A P in the ear's negative space — moved to the subject letter, where it belongs.

**Theme**
1. The bowl is a casino chip — **lives**. It is one clean idea, it is the Rolling Paradise resort, and the chip's round shape is also the P's bowl.
2. Dice pips — dies. It reads as a dot-matrix display.
3. Roulette bowl — dies. It turns into a ship's wheel (seen in the first refine; see below).
4. Crown — dies. It is royal cliché and adds a second idea.
5. Palm — dies. Weak at small sizes.
6. Diamond counter — parked. It is too small to read.
7. Sunset stripes — dies. They are period nostalgia, which is not ours.
8. P on a die face — dies. It is a container.

**Subject**
1. The bowl is the roaring head and the counter is the open mouth — **lives**. It is the riskiest idea and the most Blockhaus: one shape that is both the letter and the animal.
2. Paw-print counter — dies. It is stuck on.
3. Ears on the bowl — dies. It is cute.
4. A standing bear as the stem — dies. The letter is lost.
5. Claw-slashed stem — dies. It is decoration.
6. Head in the counter — dies. It is stuck on.
7. Paw as the P — parked. It is a decent second.
8. Hump line draws the P — dies. It is too abstract to read as a bear.

**Dual**
1. The P's bowl closes on the B's stem, sharing one stroke — **lives**.
2. Stacked — dies. It reads as a B.
3. P inside the B's counter — dies. It is laid over, not built in.
4. Mirrored — dies. It reads as a mirrored P.
5. B with a descender — dies. It reads as a B alone.
6. Chip roundel — dies. It is typed letters in a badge.
7. Italic interlock — dies. Wrong studio.
8. Pixel grid — dies. It is primitive.

## Refine and iterate log

- **Action v1–v2.** These were primitives (circles and capsules). The legs read as tubes stuck on with inner outlines. Redrawn: the near legs are now separated from the body by a cast shadow instead of black lines, and the far legs are painted in shadow.
- **Action v3–v5.** This was a walking pose with pillar far legs. Redrawn into the extended gallop: both near legs reach, and the far legs repeat them lower down. A 4.5 px inner keyline now appears only where a near leg crosses a far leg. The rule across the set is that a keyline separates near from far, and shadow separates near from body.
- **Head v1.** The muzzle was a pointed rat or dog muzzle with a deep dish. Redrawn at head-mark scale in `bear.py`: broad domed crown, brow, a shallow dish, and a long, deep, blunt muzzle with the nose pad on its tip. The jaw drops in a roar. The action mark reuses exactly this geometry at 1/2.1 scale, so the two are the same bear by construction.
- **Head v2–v4.** The mouth looked closed because the tongue shadow merged with the jaw shadow. The jaw is now lit, and the shadow is limited to the throat plus a narrow plane under the muzzle.
- **Head v5–v7.** The bust read as a flat slab, and a hump line I added looked wrong. Redrawn: the hump rises behind the ears, the base is cut on a diagonal parallel to the jaw, and the head casts its shadow down onto the neck, which separates head from body.
- **Action v9–v11.** I placed the shared head. The head was too high and merged into the hump, so it was lowered by 18 px and given an occlusion shadow on the shoulder.
- **Theme v1–v3.** In v1 the radial spots ran across the whole ring and read as a ship's wheel. The spots are now short blocks on the outer edge only, like a real chip. The weight went down from 76 to 62. The spot that hit the stem was removed, and a 2 px pinhole at the stem joint was removed too.
- **Subject v1–v3.** v1 had a crocodile muzzle. The bowl is now shorter and rounder, the mouth is wedged open toward the front, and the two canines (upper and lower) almost close the bowl, so the counter still reads as enclosed.
- **Dual v1–v5.** In v1–v2 the weight was too heavy, the counters closed up, and round counters bled into the stem (a geometry bug). The fix was to clip `dshape` to its box. The B was widened. In v5 the P's bowl was lowered onto the B's waist, so one horizontal bar now runs through both letters. The ligature reads as designed rather than as two letters placed side by side.
- **Kit.** The Catmull-Rom output overshot near short arc segments (a keyline went to y = -6). Handles are now limited to a third of the chord along the neighbour tangent. All marks pass `check`.

## Art direction round (as a stranger)

1. **Sells?** The action and subject marks would sell. The subject mark is the one a club would put on a cap. The head is solid, and the dual is clean but quiet.
2. **Right subject?** The bear features are present: the hump, a dished, long, blunt muzzle, small round ears set back, a heavy jowl, and plantigrade feet. There is no mane and no dog-like muzzle any more.
3. **Silhouette at 48?** The action bear survives at 24 px as a bear shape. The head survives as a bear's head. The subject still reads as a P with ears at 24 px.
4. **Values?** Each colour region has a light and a shadow value, all from one light source. The only highlights are teeth, claws and chip spots, placed on purpose.
5. **One system?** Yes: one red, one shadow rule, one 9 px keyline, and the same skull, ears, brow and eye wedge across the action, head and subject marks. The letters share one stroke weight.
6. **Built, not stuck on?** In the subject letter, the mouth *is* the counter.
7. **Monogram?** The P and B share a stem and a bar.
8. **At 24 px?** The theme chip's spots turn to noise at 24 px, but the P survives. The dual's counters stay open.

**The weakest mark was the dual.** Its first ligature had two misaligned bars, which made it busy. I redrew it, aligning the P's bowl with the B's waist (v5). The head's slab-like bust was the next weakest and was redrawn with the hump and a cast shadow (v6–v7).

**Still open.** The theme chip is the least surprising idea, and its spots could be dropped below 48 px in a future system. The head is a profile; a three-quarter head would carry more drama, but it needs more planes than this studio's flat system allows.
