# Proline · PAR Paradise Bears · batch 1

Scripts and previews: scratchpad `v2-PAR-pro/` (lib.py: Catmull-Rom → cubic Béziers + shapely booleans; head.py is the one
head, reused by action.py; marks.py holds the letters; build.py writes the set).

## Style sheet (style.svg)
Predatory · high-roller · kinetic · engineered. Lagoon teal is the dominant colour, with deep teal for shadow, ice for lit
facets and the muzzle, jet for the keyline, white for fangs and glints, and blaze used only on the eyes and the bite (and
the die's one-pip). Key light is high front-right. Shadows are hard facets. There is one 9 px jet keyline. The letters are
sheared 12°, with octagonal bowls, slab serifs cut at 45°, and a chisel bevel that drops down-right.

## Internal review of the broad pass (ideas.svg)
**Action.** A1 (charge, paw leading) lives: it is the predator mid-attack with the weapon foremost. A2 (rearing) dies
because it is a static, upright cliché. A3 (bursting through a chip) dies as a badge for its own sake. A4 (side-on) is the
safe flat view and dies. A5 (pounce onto the ball) is a possible alternate but muddier. A6 (claw cuts only) is clever but
not "the subject in action", so its idea moves into the speed cuts. A7 (surfing the lagoon) is risky and charming, but it
reads soft. A8 (head-on foreshortening) is unreadable at 48.

**Head.** H1 (three-quarter roar over the hump) lives. H2 (profile) is too close to an existing NBA bear. H3 (head-on and
closed) is cold, with no attack. H4 and H6 lean on badges and crowns. H5 (low-poly) is too gimmicky to be the system's
face. H7 (crop) breaks at 24. H8 (silhouette) reads as a cat.

**Theme.** The risky T2 (the die) is developed: "Rolling Paradise" in one letter, with facets built in. T1, T3 and T7 are
decent, but they are decorations stuck on a letter. T5 and T8 are illegible, and T6 is a badge.

**Subject.** S1 (the bowl is the head) lives because the bear is structural. S2 (claw slashes) is stuck on. S3 (claw bowl)
is too abstract. S4 is too small. S5 and S6 are clip-art. S7 reads as a mouse. S8 is lumpy.

**Dual.** D1 (the shared stem) read as "FB" in the rough and died. D2 and D5 are plain overlays. D3 fails at 24. D4 and D8
are illegible. D6 is a badge. Moving on: a woven P and B.

## Iteration log
- **Head v1.** A flat profile with a long muzzle read as a seal or a dog. **v2** became a three-quarter view with two eyes
  and a dropped jaw, but it read as a sleepy smirk. **v3** got a V of brows, cut eyes, a full roar and snarl creases.
  **v4** tried spiky cheek tufts, but that is a mane (a lion), so it went back to a heavy jowl with blunt notches. **v5**
  shortened the muzzle (×0.86 forward of the stop) so the snout is blunt and the head reads as a grizzly, not a wolf.
- **Action v1.** A side-on, lumbering crawl with a long human arm. **v2** became a diagonal wedge: the rump high at the
  back, the head low, the near paw thrown forward with claws. **v3** lowered the head so the shoulder hump is the high
  point (the grizzly cue), and widened the paw with five hooked claws. **v4** angled the far foreleg back to push off,
  lengthened the plantigrade hind foot, gave the near forearm bulk and an elbow tuft, and cut a shadow facet that
  separates the foreleg from the barrel. The head is the same module as the head mark (head.py), scaled 0.56.
- **Theme v1.** The die faces were mis-classified: the normals were flipped, so every face came out dark. **v2** has a lit
  top face, a shaded side, and a counter that is a red one-pip (a real die's one is red), with two pips on the top and three
  on the side. The ladder cuts were dropped as noise.
- **Subject v1.** The muzzle was long and the ear small, so it read as a rat. **v2** has a big round ear for the serif, a
  brow dome and a blunt muzzle. **v3** deepened the mouth notch and enlarged the fangs. The claw cuts on the foot read as
  grass and were removed.
- **Dual v1.** The B covered the P's bowl ("FB"). **v2** moved the B down and right, so the P's bowl lower corner passes
  over the B's top bar and the B's stem passes over the P's lower arm: a true weave. Clipped repaints left hairline seams,
  so the keyline is now repainted as a ring only.

## Art direction round
1. **It sells.** The action mark and the head have the modern predator-rebrand register. The die P is the surprise
   people will remember. The dual was the weakest: it was competent but generic.
2. **Right subject.** Hump, round ears, a blunt dished muzzle, plantigrade feet and long fore-claws: a grizzly, not a wolf
   or a lion.
3. **Silhouette and focus.** Action: the head and the claws, on a diagonal. Head: the blaze eyes. Theme: the red pip.
   All of them survive at 48.
4. **Values.** There are three values per region on every mark. The jowls, brow, belly and far limbs turn into deep
   teal, and ice rakes the crown, the hump and the muzzle top.
5. **One system.** The same head module is used in both bear marks. All three letters share one shear, cut and bevel,
   and one keyline.
6. **Built in.** In the subject mark, the bowl is the head and the ear is the serif.
7. **Monogram.** It is woven. Fix applied: one speed cut now slices both letters on a single line, so they move as one
   mark and carry the Proline cut.
8. **24 px.** Every mark keeps its main shape. The die's small side pips drop out at 24, which is acceptable.

Unsure: the dual is still the plainest of the five, and the subject's head may read as a generic mammal at 24.
