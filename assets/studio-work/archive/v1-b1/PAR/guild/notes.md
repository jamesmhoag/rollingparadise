# Old Guild · PAR (Paradise Bears) · batch 1

## Palette (heraldic tinctures)
- **a** Or `#e3aa2c` is the one metal.
- **p** Purpure `#4a2370` is the field colour. It stands for royal Paradise and the resort's night.
- **s** Gules `#c22032` is the armed-and-langued colour (tongue, claws, crown jewels).
- **k** Sable `#1b1420` is used for the contour line (about 5 px) and the fine interior lines.

Every charge is or on purpure, or purpure on or, or gules on or. Colour never sits on colour and metal never sits on metal. Where gules meets gules (the tongue in the mouth), a sable line keeps the two apart.

## Broad pass (ideas.svg)
**Action**
- A1: head erased in profile, roaring.
- A2: head affronté (facing the viewer).
- A3: demi-bear swiping.
- A4: head plus a raised gamb.
- A5: head muzzled.
- A6: crowned head affronté.
- A7: head on a shield over claw slashes.
- A8: head in a sun in splendour.

**Theme P**
- T1: crowned P on an escutcheon with a lozenge pip.
- T2: palm-trunk P.
- T3: P built from a sun in splendour.
- T4: P on a chequy (gaming-table) field.
- T5: P spelled out in dice pips.
- T6: sceptre-stem P.
- T7: P in an annulet.
- T8: P on a lozenge.

**Subject P**
- S1: the bowl is the bear's head and the mouth is the counter.
- S2: the stem is a gamb erased and the paw curls into the bowl.
- S3: a bear rampant clasping the P.
- S4: a head stuck on the P.
- S5: P drawn as claw slashes.
- S6: the bowl is a paw print.
- S7: P with ears.
- S8: a head-erased stem.

**Dual PB**
- D1: per pale, counterchanged.
- D2: B with the P interlaced.
- D3: per fess, P in chief and B in base.
- D4: crowned PB ligature.
- D5: two shields accolée.
- D6: P with a bear's-head B.
- D7: a roundel monogram.
- D8: a gamb and a B.

## Internal review
**Action**
- **A1 goes forward.** "A head erased" is the brief's own attitude. The profile gives the clearest silhouette at 48 px, and the open mouth puts the tongue (langued gules) where it reads.
- A2, A6 and A8 die. A face-on head drifts toward cute and soft, which the brief forbids, and the crown and the sun pile a second idea on top.
- A3 dies because it is a body, not a close-up.
- A4 dies because the paw crowds the head. We save the gamb for the subject letter.
- A5 dies because a muzzle reads as defeated.
- A7 dies because the claw slashes are a graphic device, not heraldry.

**Theme P**
- **T1 goes forward.** It is the brief's "letter set on a field", and its theme reads straight away: royal (the crown and "Royal Paradise Field") and casino (the lozenge of the house diamond).
- T2 and T3 die. A palm or a sun as a stroke breaks the letterform, and both look like resort clip-art.
- T4 dies because chequy fights the letter at small sizes.
- T5 dies because a P made of pips is not a drawn letter.
- T6 is weak at the bowl.
- T7 and T8 are mere containers with no theme.

**Subject P**
- **S2 goes forward.** "A bear's gamb erased" is a true heraldic charge. The leg *is* the stem and the claws close the bowl, so the letter becomes the subject. It also keeps the set from repeating the action head.
- S1 was strong, but it repeats the action mark's roaring head. It is kept as the reserve.
- S3 fails the bar for a letter mark.
- S4 is a picture stuck on a letter, which the assignment forbids.
- S5 loses the letter.
- S6 is a pet-paw print and reads cute.
- S7 is cute.
- S8 is muddled.

**Dual PB**
- **D1 goes forward.** Counterchanging per pale is the most heraldic way to pair two letters, and the metal/colour rule is satisfied by design.
- D2, D4 and D7 die because interlaced Lombardic forms muddle at 48 px.
- D3 dies because a per-fess stack makes each letter tiny.
- D5 dies because it gives two small shields.
- D6 and D8 mix techniques.

## Refinement
- The letters are Lombardic broad-nib capitals, drawn as outlines rather than set from a font. Each has a waisted stem that flares to pointed cusps at head and foot, a crescent bowl that swells on the right and thins top and bottom, and a fine sable hairline engraved down the stem. P and B share one construction (`letters.py`), so the set speaks one hand.
- The bear's head is built from one silhouette. The fur is shown in fine tapered sable locks, and each lock runs into a silhouette tuft so the interior lines follow the outline's logic. The erased edge is cut into flame tufts, and the gamb's foot uses the same erasure language.

## Iteration pass log
**Action**
- *Round 1 (first draft):* the mouth was a thin slit, the neck dwarfed the head, and the snout was long like a wolf's. I opened the jaw to about 60°, drew a heavier lower jaw, and compressed the neck (y ×0.72 below the jaw, x ×0.86 behind the skull) so the head carries about 60% of the mark.
- *Round 2:* the spiky nape read as a lion's mane. I replaced it with a bear's shoulder hump carrying two small tufts and kept the flame energy in the erased base.
- *Round 3:* the hooked tongue looked like a sportswear swoosh. I redrew it as a heraldic tongue lolling out past the canines with a rising tip and a groove line, and clipped it to the mouth so it no longer pokes through the cheek. I also cut the busy lower molar row and added a lip-corner line.
- *Preview check:* the silhouette and the gules mouth hold at 48 and 24, and at 24 the TV pixels still show the gape.

**Theme**
- *Round 1:* a nib-sweep P left seams and artifacts, its horned shoulder spur read as devilish, and the foot was clumsy. I redrew the P by hand as a Lombardic outline and removed the spur.
- *Round 2:* the letter was too Roman and too small, and the crown had pin-holes. I added a gold bordure with a sable inner line and a rim under the crown leaves to close the holes.
- *Round 3:* the foot cusp touched the bordure (a metal-on-metal tangent) and the bounds reached 497. I scaled the P to 0.92, shifted it up and right, and brought the shield base up to 486.

**Subject**
- *Round 1:* the paw read as a cane or trunk, and the claw bases were blunt. I scalloped three toe lobes with division lines and drew the claws *behind* the paw so their bases tuck under the toes.
- *Round 2:* the bowl did not close and the stem was a plain slab. I extended the inner claw to the stem and added a fur tuft at the waist (the blackletter waist thorn, done in the subject).
- *Round 3:* the claws merged into one red mass. I fanned the tips apart.
- *Preview check:* the P reads at 24 px and the gules claws read as claws at 48.

**Dual**
- *Round 1:* the letters overran the pale and the edges, and the P's bowl crossed onto the or half (metal on metal). I widened the shield into an Iberian (round-based) form, scaled the letters to 0.76, and kept each letter inside its own tincture.
- *Round 2:* the mark felt plain. I added a sable fine inner line inside the contour and smoothed the B's waist.
- *Preview check:* PB is legible at 48 and 24, and the counterchange still separates on the TV greens.

## Open doubts
- The dual is the most conservative mark of the four. It is clean, but it has the least illustration in it.
- The action's neck fur is still somewhat regular.
- S1 (the bowl as a bear's head) is held in reserve if the owner wants the subject letter to be more of a face.

## Art direction round
The art director reviewed the set: keep the theme, the dual is fine, and redraw the action and the subject.

**Action** (rebuilt from a new silhouette in `action2.py`)
- *"Reads as a lion":* I removed the mane completely; the nape and shoulder are now one smooth line. The skull is shorter and rounder, the ear small and round, and the muzzle heavy and blunt with a big sable nose. Fur breaks only at the erased (torn) edge at the base. I shortened the neck so the head carries the mark.
- *"Flat red wedge, beak-like tongue":* I drew a proper open mouth. The upper lip line and the lower jaw (with a chin and a jaw line) are separate outlines, and there is a lip-corner line at the back. Gold fangs sit top and bottom, with molars on both jaws. The red tongue lies on the floor of the mouth, passes under the lower fang and rolls out over the lower lip with an upturned tip (langued gules). The teeth are painted over the tongue so both fangs stay readable.
- *Why the fangs are gold, not red:* the mouth interior is gules. Gules teeth would vanish against it, and a sable throat behind a gules tongue would put colour on colour. So the fangs are or, and "armed gules" is carried by the gamb's claws in the subject mark.
- *Small sizes:* in the preview at 48 and 24 the head reads as a bear (round ear, blunt muzzle) and the gape still shows on the TV pixels.

**Subject**
- *Toe structure:* the paw front is now three bulbous toe lobes with deep notches and division lines. They run around the outside of the bowl, so the bowl itself is the paw.
- *Claws:* the three sickles were redrawn at about 40 px (they were 22–28 px). Each emerges from behind its own toe and hooks back; the lowest closes the bowl onto the stem.
- *Small sizes:* at 48 px the claws now read as separate red hooks. On the TV pixels the paw silhouette (lobes plus claws) is clear rather than a plain hook.

**Dual:** I considered the optional paw in base and left it out. A paw on the pale would have to be counterchanged. Gules claws on the purpure half would be colour on colour, and a clawless paw print is the cute S6 direction we killed. The dual stays as approved.

**Theme:** unchanged, as directed.
