# The studios' briefs (GT-6n, second direction: 9 December)

Ten studios design every Grid Iron and Kickball club's symbols. A studio is defined by its **aesthetic**: its mood,
its palette, its form and value, the themes and eras that drive its work, and the kind of major-league identity it is
known for. A studio is not defined by a construction method. No studio is limited to "tubes" or "geometry only". Every
studio draws real, polished, professional sports marks; what differs is the taste behind them.

## The bar

The work is presented to a major-league club as a pitch. It must sit beside the primary marks of NFL, NBA, MLB, NHL and
top-flight football clubs and look like it belongs there. That means:

- **A commanding silhouette.** Readable as a shape before any detail, with one clear focal point (the eyes, the
  weapon, the letter's spine).
- **Confident illustration.** Correct, stylised anatomy; attitude in the face and pose; a dynamic angle (three-quarter
  views and leaning poses are the norm, flat side-on is the exception).
- **A value system.** A clear light, mid and shadow structure (two or three values per colour region), highlights
  placed on purpose, shadows that describe form. Not flat cut-outs.
- **A keyline system.** One consistent outline logic across the whole set (a single dark keyline, or a double
  keyline, or none if the studio's look calls for it), with even weight and clean joins.
- **A limited, owned palette.** Three to five colours that feel like a brand, with contrast that holds on light and
  dark grounds.
- **Custom letterforms.** Drawn for the club, with proper weight, contrast, serifs or terminals, and spacing. A letter
  must look designed, never typed.
- **A system.** The five marks share one character, one palette, one keyline and one letter style. They look like the
  primary mark, the alternate and the monograms of one identity.

**No words.** The club's name and its town are never drawn. They are added in the Logo maker. Letters appear only where
the mark is a letter.

**Take risks.** Bold ideas are wanted. A risky idea with potential is developed, not dropped for safety. Polish comes
from iteration, not from playing safe.

## The five marks

| Kind | File | What it is |
| --- | --- | --- |
| In action | `action.svg` | The subject in action: the body (or most of it) doing what it is known for, at full energy (the charge, the pounce, the strike, the leap, the dive). The primary mark. |
| Head | `head.svg` | The same character close up: its head (and shoulders, if wanted), in profile or head on. The alternate mark: the cap, the helmet, the centre ice. It must be visibly the same character as the action mark. |
| Letter in theme | `theme.svg` | The club's letter built from the club's theme (its town, its place, its era, its world), without the animal. |
| Letter with subject | `subject.svg` | The club's letter with the subject combined into it. A part of the subject becomes part of the letter, or the letter takes the subject's form. |
| Two letters | `dual.svg` | The club's two letters (the town's and the name's) as one designed monogram (an interlock, a ligature, a stack), in whichever technique suits the pair. |

## The process

1. **The style sheet first** (`style.svg`). Before any mark, the studio sets out its look for this club: three or four
   mood words; the palette as swatches with their roles (body, shadow, highlight, keyline, accent); a value study (how
   light falls on the subject, in simple tones); the form vocabulary (the shapes, angles and curves this identity
   lives in); the letter direction (a few drawn sample letters); and one line on the league identity it would sit
   beside.
2. **Broad** (`ideas.svg`). At least eight different ideas for each of the five kinds, rough. They must be different
   ideas, not variations of one. Include the risky ones.
3. **Internal review** (`notes.md`). Judge every idea against the style sheet and the bar. Develop the best ones, risky
   ones included, and say why each one lives or dies.
4. **Refine.** Draw the five properly at 512.
5. **Iterate.** Render them (`node tools/studio-art.mjs preview …`) and look at them at 512, 128, 48 and 24. Critique
   them against the bar and the art director's checklist, then redraw, more than once. Log what changed and why.
6. **Art-direction round.** Look at the set as a stranger seeing the pitch, and fix what would not sell.

**Batches**, each started fresh, never looking at any studio's earlier work:

- **Batch 1:** the club's own subject and town.
- **Batch 2:** the subject the studio thinks the town should have. Argue for it in `set.json` "pick".
- **Batch 3:** the club's subject for a different town of the studio's choosing. The letters follow the new town.

## The studios

Each studio is described by its **mood**, **palette**, **form and value**, **influences** (the themes and eras that
drive it, and the identities it sits beside), **letters**, **with the subject**, the **risks it takes** and the
**pitfalls it avoids**.

### Varsity Works
- **Mood:** proud, tough, traditional, hometown muscle.
- **Palette:** saturated collegiate primaries and metallics (cardinal, royal, navy, forest, old gold, silver) with
  white or cream trim.
- **Form and value:** heavy, compact, wide-shouldered forms; bold two-value shading; a strong double keyline (trim,
  then dark).
- **Influences:** the great American college and pro primary marks of the 1990s and 2000s, with their snarling mascot
  heads and block-letter alternates.
- **Letters:** slab and block athletic capitals with outlines and drop shadows, built for a jersey chest.
- **With the subject:** fierce and determined, a fighter's face. It reads as tough rather than cartoon.
- **Risks it takes:** oversized mascot heads breaking out of letters; aggressive cropping.
- **Pitfalls:** clutter, thin lines, a cute register.

### Proline
- **Mood:** fast, modern, aggressive, premium.
- **Palette:** a tight palette of one dominant team colour, black, white or silver, and one hot accent (volt, blaze,
  electric blue) used sparingly.
- **Form and value:** sharp, angular, forward-leaning. Sculpted, faceted shading with crisp highlights; speed cuts;
  a heavy single keyline.
- **Influences:** modern pro rebrands, with their sleek predator heads, eyes that cut, and italic slab monograms.
- **Letters:** sheared italic customs with bevelled and cut terminals, which feel engineered.
- **With the subject:** predatory, mid-attack, the weapon foremost; three-quarter views with intense eyes.
- **Risks it takes:** extreme dynamism, asymmetric compositions, negative-space cuts.
- **Pitfalls:** badges for their own sake, softness, period nostalgia.

### Heritage & Co.
- **Mood:** timeless, dignified, understated, old-money sport.
- **Palette:** muted classics (navy, oxblood, bottle green, old gold, bone). Never neon.
- **Form and value:** balanced and often symmetrical; refined shading with engraved-line detail where it helps; a
  fine keyline or none; roundels and medallions used when they serve the mark.
- **Influences:** historic baseball and hockey identities, coinage, pre-war athletic clubs, team crests that have not
  changed in a century.
- **Letters:** Roman and classic serif capitals, finely drawn, with real contrast; elegant monograms.
- **With the subject:** noble, composed, sculptural; power held in reserve.
- **Risks it takes:** restraint as a statement (a single elegant line or a quiet profile), letting craftsmanship carry
  the mark.
- **Pitfalls:** gimmicks, cartoon expressions, trendy effects.

### Splash Studio
- **Mood:** joyful, loud, irresistible, the mascot everyone buys a cap for.
- **Palette:** bright and fun, three or four saturated colours with a dark outline colour and white highlights.
- **Form and value:** round, bouncy, exaggerated proportions; glossy two-tone shading with bold highlights; a thick
  outline.
- **Influences:** the best minor-league and spring-league character brands, mascot logos that are cheeky but
  professionally illustrated.
- **Letters:** fat, bouncy display letters with weight and personality, shadows and a hint of 3D.
- **With the subject:** a big personality and expression (a grin, a roar with attitude, a wink), one trait pushed
  far.
- **Risks it takes:** humour, surprise and attitude.
- **Pitfalls:** childishness, sloppy shapes, menace without charm.

### Banner & Script
- **Mood:** nostalgic, warm, motion and summer evenings, Americana.
- **Palette:** ballpark classics (navy, red, cream, kelly green, gold).
- **Form and value:** flowing, swept and horizontal; the subject in motion with trailing strokes; vintage two-tone
  shading; a cream keyline with a dark edge.
- **Influences:** classic baseball tail scripts, swash-and-underline wordmarks, vintage pennants and patches.
- **Letters:** connecting script capitals with tails and swashes, and athletic serifs.
- **With the subject:** caught at full speed or in a swing, three-quarter view, with energy flowing backwards.
- **Risks it takes:** big expressive swashes; subject and letter flowing as one line.
- **Pitfalls:** stiffness, blocky geometry, cluttered underlines.

### Deco House
- **Mood:** glamorous, luxurious, metropolitan, the club as a grand hotel.
- **Palette:** metals (gold, champagne, chrome) on deep jewel grounds (jet, emerald, burgundy, midnight blue).
- **Form and value:** strong symmetry, stepped and fanned geometry, sunrays, chevrons; polished metal shading with
  bright highlights; a thin inline.
- **Influences:** 1920s and 1930s art deco architecture, ocean liners, cinema palaces, luxury badges.
- **Letters:** tall deco capitals with high waists and inlines; elegant stacked monograms.
- **With the subject:** stylised and heroic, like a hood ornament or a building's relief.
- **Risks it takes:** the subject turned into architecture, radical symmetry.
- **Pitfalls:** fussiness, flat cut-outs with no metal, illegibility.

### Frontier Signs
- **Mood:** rugged, weathered, independent, outdoors.
- **Palette:** earth and leather (rust, saddle brown, sage, sand, faded red, slate), with at most four colours.
- **Form and value:** sturdy, grounded forms; texture from carved or etched cuts that describe the form; hand-cut
  edges; plank, star and brand shapes when they help.
- **Influences:** western trade signs, national park posters, branding irons, rodeo and outdoor-goods badges.
- **Letters:** Tuscan, Clarendon and western capitals with flared and split serifs; ranch-brand ligatures.
- **With the subject:** wild and powerful in its landscape; strong anatomy; carved detail.
- **Risks it takes:** texture, rough edges, rustic warmth in a slick league.
- **Pitfalls:** neon, gloss, mechanical perfection.

### Old Guild
- **Mood:** ancient, proud, ceremonial, centuries of honour.
- **Palette:** heraldic tinctures: one metal (gold or silver-white) with one or two colours (red, blue, green, black,
  purple). Colour is never placed on colour.
- **Form and value:** heraldic stylisation, spiky and flamelike; parts clearly separated; a dark contour with fine
  interior lines; shields and free-standing charges.
- **Influences:** European football crests, civic and royal arms, guild badges.
- **Letters:** blackletter and broad-nib capitals; crowned monograms.
- **With the subject:** heraldic attitudes (rampant, salient, a head erased), fierce, with tongue and claws in a
  contrasting tincture.
- **Risks it takes:** full heraldic drama.
- **Pitfalls:** softness, gradients, the wrong animal (a bear is not a lion).

### Blockhaus
- **Mood:** clever, modern, confident, reduced.
- **Palette:** two or three flat colours with strong contrast (signal red, black, off-white, cobalt, ochre).
- **Form and value:** bold geometric simplification with smart negative space; an even weight; flat or a single
  shadow value. Reduction, never primitiveness.
- **Influences:** modernist identity design, Olympic pictograms, minimal contemporary club rebrands.
- **Letters:** geometric grotesk capitals, perfectly constructed; monograms that share strokes.
- **With the subject:** the fewest shapes that still read instantly as that exact animal, with real anatomy reduced,
  not invented.
- **Risks it takes:** a single clever idea (a negative-space reveal, a letter that is also the animal).
- **Pitfalls:** robot faces, icons that could be anything, clip-art.

### Tubeworks
- **Mood:** electric, nocturnal, retro-futurist, the city after dark.
- **Palette:** electrics (hot pink, cyan, violet, lime, amber) on deep night (navy, black, purple), with chrome.
- **Form and value:** sleek, fast forms; chrome and glow shading; neon lines as accents and rim light on solid,
  well-drawn forms; speed streaks.
- **Influences:** 1980s synth and arcade culture, neon nightlife signage, retro-futurist expansion-team identities.
- **Letters:** chrome italic and neon script capitals; letters with glow and gleam.
- **With the subject:** sleek and powerful, lit by neon from the side, fierce in shadow.
- **Risks it takes:** a full night-time palette, glow, cinematic lighting.
- **Pitfalls:** stick-figure line drawings, weak forms hidden behind glow.

## The file rules

The canvas is 512 × 512. Every part stays at least 16 px inside the edge, so nothing is ever cut off. Use
`viewBox="0 0 512 512"` and `<path>` elements only, in absolute coordinates: no groups, transforms, strokes, gradients,
text or images. Each path is filled with one of the set's palette colours, at most six inks. Shading and highlights are
separate shapes painted in order. `data-cut="1"` cuts through what is under it. The fill rule is nonzero.

## The art director's checklist

1. **It sells.** Would a club's board buy it as a major-league mark, beside the league's best? If not, what would make
   it?
2. **The right subject.** The anatomy is that animal's, not a cousin's: skull, muzzle, ears, hump, horns, beak, tail.
   A bear with a mane is a lion.
3. **A strong silhouette and a focal point.** It reads as a shape at 48 px, with the eye drawn to one place.
4. **A real value structure.** Light, mid and shadow describe the form, and the highlights are placed on purpose. Not
   flat cut-outs.
5. **One system.** The action mark and the head are the same character. The letters share one hand. The palette and
   keyline are consistent.
6. **Built, not stuck on.** In the subject letter, the subject is structural. Ornaments grow from the letter's outline.
7. **A designed monogram.** The two letters interlock or share strokes; they are not laid over each other.
8. **Clean at 24 px.** The main shape survives. Nothing swallows the letter.
