# Old Guild · Paradise Bears (PAR) · batch 1

Generator scripts (scratchpad, not in the repo): `geom.py` (point-list splines → cubic Béziers, shapely unions/insets,
corner-aware Bézier output), `kit.py` (one keyline/separation/light system), `bear.py` (the one head), `action.py`,
`mk_head_mod.py`, `letters.py` (Paradise Gothic, crown, shield), `theme.py`, `subject.py`, `dual.py`, `style.py`, `ideas.py`.

## Style sheet (style.svg)
Ancient · royal · fierce · ceremonial. Heraldic tinctures: Or (body p, shadow e, highlight w), purpure (s, fields only),
gules (a: tongue, claws, eye, jewels), sable (k: keyline and interior lines). Colour is never placed on colour: gold
on purple, red on gold, sable round everything. Light from the upper left, three values per tincture, flame-edged shadows.
Form vocabulary: hooked flame tufts, sickle claws, lozenges, heater shield, royal crown, erased edges. Letters:
"Paradise Gothic", blackletter on a 40° nib with the Old English shadow-hairline and lozenge node, lozenge feet,
a Fraktur thorn on each bowl.

## Internal review of the broad pass (ideas.svg)
**Action.** Rampant, far paw raised — lives: true heraldic attitude, and a bear genuinely rears; the raised paw fills the
top right and gives an X silhouette. Salient — dies: a leaping bear reads as a dog/cat. Passant charge — dies for the
primary (flat side-on, the exception per the bar) but noted for batch 2. Guardant symmetric — risky, dies: frontal bear
reads teddy. Holding a die — dies: prop clutters, casino belongs in the letters. Statant on a mound under a palm —
dies: scenery. Demi-bear issuant from a crown — the best risky one, kept in reserve; it competes with the dual's crown.
Breaking a shield — dies at 48 px.
**Head.** Erased roaring profile — lives (same head as the action, heraldic "erased"). Guardant full face — dies (cute).
Crowned three-quarter — tempting, dies: crown on an animal is a lion convention. Roundel / shield — die: the frame
shrinks the bear at 24 px. Jaws closed — noble but loses the gules tongue. Gamb swiping across — risky, dies: two
subjects. Couped bust — dies (looks like a trophy).
**Theme.** Crowned P on purpure shield with lozenge bordure — lives: royal (Royal Paradise Field), casino (diamond
lozenges), one metal one colour. Dice terminals — gimmick. Catherine/roulette wheel bowl — the risky one with potential
("Rolling"), dies only because the bowl stops reading as P at 24 px. Sun in splendour — colour fight with the crown.
Palms, lozenge frame, crossed keys, castle tower — weaker or illegible.
**Subject.** Bear's gamb erect as the stem — lives: a real heraldic charge, structural, not stuck on. Head as bowl,
climbing bear, issuant head, paw-print counter — stuck on. Claw slashes — risky, reads as damage. Hooked-claw stem —
reads as a J. Negative-space P in a bear — illegible.
**Dual.** Crowned interlace — lives. Shared-stem ligature — built and rejected (reads "AB/HB"). Stack in lozenge,
back-to-back, roundel, P inside B, crossed gambs, shared crown tine — cluttered or illegible.

## Iteration log
- **Head v1** neck column narrow, lower jaw a duck-bill, googly white eye. **v2** jaw merged into the skull (keyline only
  round the mouth), gules eye with small pupil, heavier brow. **v3** muzzle shortened and forehead domed by a warp
  (was wolf/dog), hooked flame tufts. **v4** bust widened and cropped (head fills the frame), neck shadow flame-edged,
  stray highlight streaks removed.
- **Action v1** raised far paw over the head: a lump behind the ear. **v2** paw raised up and back: read as a curled
  tail. **v3** straight raised arm from the hump: reads as an arm. **v4** forelimb rebuilt shoulder → elbow → forearm,
  hackles as hooked flames, rim highlight computed on a smoothed silhouette so tufts don't sparkle, cast shadow of the
  arm on the chest, haunch/shoulder interior lines. **v5** claws lengthened into sickles.
- **Letters** v1 nib Fraktur (crude), v2 drawn contours (lumpy), v3 Olde English nib (good), v4 fractured Textura
  (generic), v5 curved bowls + fractured stem + shadow-hairline with node + thorn (kept).
- **Theme** v1 P overflowed the bordure, cross had zero width; v2 refitted, lozenges ride the bordure, cross rebuilt.
- **Subject** v1 fist-like paw, stubby claws; v2 profile paw (read as a bird head); v3 palm-out paw (pads read as a
  face — killed); v4 back-of-paw with knuckles and gules sickle claws, paw merged into the leg.
- **Dual** v1 interlace muddled; v2 shared-stem ligature (reads AB); v3 interlace with explicit weave; v4 B moved down
  and right so the two touch at one crossing only.
- All marks auto-fitted to the 16 px margin (the mitred keyline on flame tips had pushed past it).

## Art direction round
1 Sells: action and head read as one fierce heraldic bear; theme is the strongest crest. 2 Right subject: no mane, no
tufted tail; round ears, dished muzzle, hump, plantigrade feet, long claws. 3 Silhouette: action X-shape and head bust
hold at 48; TV 11 is a blob for every mark. 4 Values: three per tincture, planes described. 5 System: same head, same
keyline, same Gothic hand, same crown in theme and dual. 6 Subject is structural (the gamb is the stem). 7 Monogram:
weakest at review — redrawn (v4) so the B threads the P once instead of piling on it. 8 At 24 px: theme, head, action
survive; dual is the weakest at 24 (fine hairlines drop out).
Open doubts: the action's far arm still slightly "grows from the back"; the subject's bowl lacks the shadow-hairline
of the other letters; the head's interior fur lines could be more deliberate.
