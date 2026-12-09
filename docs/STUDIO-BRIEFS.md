# The studios' briefs (GT-6n)

Every club symbol in Grid Iron and Kickball is designed by ten studios. Each studio works to its own written brief,
below, and to the assignment that every studio shares. The briefs cover every part of a mark: palette, line,
shape, how the subject is drawn, how letters are built, composition, detail at scale, and what the studio never
does. Each studio chooses its own colours for every set, within its palette rules. A studio does not take the
club's colours because they are the club's.

## The assignment (every studio)

**The bar.** A mark must hold up beside the primary marks and secondary iconography of a major-league club at full
resolution. That means a full-size crest drawing, not an app icon. The mark is designed at 512 × 512 and has to
hold up when drawn at 48 px, but it is not designed down to the small size. Detail that only shows at full size
is allowed, provided the silhouette and the big shapes still read when the mark is small.

**No words.** Never draw the club's name, its town, or any word. Names are added in the Logo maker. Letters are
allowed only where the mark *is* a letter (the letterized marks).

**Four marks per set:**

| Kind | File | What it is |
| --- | --- | --- |
| In action | `action.svg` | The subject in action, close up: a head-on or profile view of the subject doing what it is known for (the charge, the snarl, the strike, the dive). "Mascot" does not have to mean an animal. Use the subject the brief gives. This is not a full-body side-on silhouette; get close. |
| Letter in theme | `theme.svg` | The club's letter built from the club's *theme*: the world of the town and the club, meaning its place, era, materials and trade. It does not use the animal. |
| Letter in subject | `subject.svg` | The club's letter built with the *subject* combined into it: a part of the subject becomes a stroke of the letter, or the letter becomes the subject's form. It is not a letter with a picture stuck on it. |
| Two letters | `dual.svg` | The club's two letters (the town's and the name's), interlocked or stacked, in whichever of the two techniques (theme or subject) suits this pair best. |

**The frame.** The canvas is 512 × 512. Every pixel of the mark stays at least 16 px inside the edge, keylines and
shadows included, so nothing is ever cut off. The mark is sized by its own bounds, so a wide mark is wide and a
tall mark is tall. Do not pad it into a square.

**The file.** Each SVG uses `viewBox="0 0 512 512"` and contains only `<path>` elements with absolute coordinates.
It has no groups, transforms, strokes, gradients, filters, text or images. Each path is filled with one of the
set's palette colours. Paths are painted in order, later over earlier. A path with `data-cut="1"` cuts a hole
through everything under it; use it for an eye or a mouth that shows the background. Fill rule is nonzero.
A keyline is drawn as a filled shape behind the art, not as a stroke.

**The process.**

1. **Broad.** Sketch at least eight distinct directions for each kind as rough thumbnails on a contact sheet
   (`ideas.svg`). The directions must be different ideas, not variations of one idea.
2. **Internal review.** Hold every direction up to the studio's brief and to the bar. Write down which ones go
   forward and why, and which ones die and why (`notes.md`).
3. **Refine.** Draw the four marks properly at 512.
4. **Iteration pass.** Render them (`node tools/studio-art.mjs preview …`) at 512, 128, 48 and 24 px. Critique
   them against the brief: silhouette, balance, weight, tangents, whether the letter reads, whether the subject
   reads, and whether the mark looks like another studio's. Then redraw. Record what changed and why.
5. Only then are they put up for the owner.

**Batches.**

- **Batch 1:** the club's own subject and town.
- **Batch 2:** the studio's own pick of mascot for the town. The studio chooses the subject it thinks the town
  should have and argues for it in its notes.
- **Batch 3:** the club's subject for a *different* town, which the studio chooses and names in its notes. The
  letters follow the new town.

Every batch is started fresh. A studio does not look at its own earlier batch or at any other studio's work.

## The studios

Each brief covers: **Palette**, **Line**, **Shape**, **Subject**, **Letters**, **Composition**, **Scale**,
**Never**.

### Varsity Works
- **Palette:** three flat colours plus a keyline colour, saturated and collegiate (cardinal, royal, forest, gold,
  navy, cream). Never more than four inks. The darkest ink is always the outer keyline.
- **Line:** a double keyline on everything. The inner keyline is the light trim (about 6 px at 512). The outer
  keyline is the dark (about 10 px). Corners are mitred, not rounded.
- **Shape:** heavy and sturdy, with slab-serif geometry. The silhouette is compact and wide-shouldered.
- **Subject:** full of effort: muscles bunched, jaw set, three-quarter head-on. Interior shapes are cut with clean
  flat planes of shadow (one shadow tone).
- **Letters:** block slab letters, outlined twice. In the subject letter, the subject bursts *through* the letter
  or wraps around it.
- **Composition:** the letter is the largest thing in any letter mark. The marks are centred and stable.
- **Scale:** big shapes; the shadow planes merge cleanly into the body at 48 px.
- **Never:** thin lines, gradients, script.

### Proline
- **Palette:** two colours plus black and white. One of the two is a hot accent (volt, blaze orange, electric
  blue), used on no more than 15% of the mark.
- **Line:** one heavy keyline, about 12 px, in black or the ground colour. Ends are cut to points.
- **Shape:** forward-leaning at about 12°, with angular faceted planes, speed cuts, and negative-space slashes.
- **Subject:** at its most aggressive. Its weapon (horn, claw, tooth, fin) is pushed toward the viewer. Eyes are
  narrowed and the brow is hard.
- **Letters:** italic, sheared, with bevelled terminals. The subject's weapon *is* a stroke of the letter.
- **Composition:** asymmetric with diagonal energy. Never contained in a badge.
- **Scale:** facets are big enough to survive at 48 px. There are at most three interior cuts.
- **Never:** badges, rounded cuteness, symmetry for its own sake.

### Heritage & Co.
- **Palette:** two inks on a third, muted and old (oxblood, bottle green, navy, old gold, bone). Never a pure white
  or a pure black.
- **Line:** fine and even. Detail is engraved with hatched parallel cuts instead of tonal shading. There is no
  keyline; the mark sits on a roundel or a plain field.
- **Shape:** classical proportion and symmetry wherever it can be had, like a coin or a medal.
- **Subject:** the head in strict profile, noble and calm, with detail carved in parallel lines. A medal struck,
  not a cartoon.
- **Letters:** Roman inscriptional capitals with bracketed serifs. The subject enters a letter as an engraved
  emblem *within* its counter, or as a refined terminal.
- **Composition:** a roundel or medallion, centred, with generous margin.
- **Scale:** at 48 px the hatching becomes a tone. The profile silhouette must carry the mark on its own.
- **Never:** aggression, italics, fat outlines, more than three inks.

### Splash Studio
- **Palette:** three bright candy colours plus black. They should be cheerful and contrasting (cherry, sky,
  sunflower, mint, grape).
- **Line:** a black outline on everything, about 10 px, with rounded joins. There is one white highlight shape on
  each big form.
- **Shape:** puffy, bouncy and round, with exaggerated proportions: a big head, a small body.
- **Subject:** face on, full of personality: a grin, big eyes, one trait exaggerated hugely.
- **Letters:** fat, inflated, cartoon letters with a black outline and a drop shadow cast down and to the right.
  The subject's part becomes the bouncy letter itself.
- **Composition:** a burst or a splat may sit behind. The marks are lively and slightly off-kilter.
- **Scale:** the outline holds everything together at 48 px.
- **Never:** menace, thin lines, heraldry.

### Banner & Script
- **Palette:** three colours, old-ballpark (navy, red, cream, kelly green, gold), plus the cream ground of a
  ribbon.
- **Line:** a ground-colour keyline about 8 px. A thin inner pinstripe on ribbons.
- **Shape:** swept and flowing, with motion lines trailing back.
- **Subject:** in motion, swept back for speed, in three-quarter profile. Its trailing part (tail, mane, wing) is
  the swash.
- **Letters:** a connecting script capital with a swash that sweeps back under, like ballpark tail-script. The
  subject's part is the swash or the tail of the letter.
- **Composition:** a ribbon or an underline is allowed. Never a shield. The marks are horizontal and dynamic.
- **Scale:** the swashes stay thick enough (at least 14 px at 512) to read at 48 px.
- **Never:** blocky geometry, badges with corners.

### Deco House
- **Palette:** a gold or metallic tone on a deep ground (jet, ink blue, emerald, burgundy), plus one hairline
  colour.
- **Line:** an inline (a thin light line inside the thick strokes). Thick stems contrast with hairlines. No outer
  keyline.
- **Shape:** strict symmetry, stepped and fanned geometry, octagons and sunrays, with cut corners.
- **Subject:** face on, as a stylised medallion: geometric planes and fanned rays (a mane, feathers, horns made
  into rays).
- **Letters:** deco capitals, tall and narrow, with high-waisted crossbars and inline stems. Square-sitting letters
  are preferred.
- **Composition:** centred and stacked, inside an octagon, a stepped frame or a sunburst, and symmetric about the
  vertical.
- **Scale:** the inline drops out below about 64 px, and the mark must not depend on it.
- **Never:** asymmetry, organic roughness, script.

### Frontier Signs
- **Palette:** earthy and weathered (rust, saddle brown, sage, sand, faded red), with at most three inks.
- **Line:** cut like a woodcut: gouge marks, chisel-edged highlights. No keyline. The edges are hand-cut, not
  mechanical.
- **Shape:** rugged and sturdy, with flared, Tuscan-serif forms.
- **Subject:** side on, like a brand burnt into leather or a carved trade sign. The detail is chisel cuts.
- **Letters:** Tuscan or Clarendon western capitals with flared, split terminals. The subject comes in as a
  carved part (a horn, a tail) or as a brand-iron mark.
- **Composition:** a plank, a star, horseshoe forms, a brand. Grounded and horizontal.
- **Scale:** the chisel cuts merge at 48 px, so the big masses must carry the mark.
- **Never:** neon, slick gloss, perfect geometry.

### Old Guild
- **Palette:** heraldic tinctures only: one metal (or as gold, argent as silver-white) and one or two colours
  (gules red, azure blue, vert green, sable black, purpure purple). Colour is never placed on colour and metal is
  never placed on metal.
- **Line:** a dark contour line about 5 px, with interior detail in fine heraldic lines.
- **Shape:** the heraldic stylisation: spiky, flamelike, emblematic, with every part clearly separated.
- **Subject:** in a heraldic attitude (rampant, a head erased with torn edges, displayed), with tongue, claws and
  horns in a contrasting tincture (armed and langued).
- **Letters:** blackletter or broad-nib capitals with pointed flares. The subject is set as a charge *on* the
  letter, or the letter is set on a field behind it.
- **Composition:** an escutcheon (shield) or a free-standing charge, upright.
- **Scale:** the parts are clearly separated so the mark stays legible at 48 px.
- **Never:** cute, soft, gradients, colour on colour.

### Blockhaus
- **Palette:** two flat colours with high contrast, from a modernist palette (signal red, black, off-white, cobalt,
  ochre).
- **Line:** none. Shapes meet edge to edge or are separated by gaps of an even width (about 12 px).
- **Shape:** pure geometry: circles, squares, 45° angles and even stroke weight.
- **Subject:** reduced to the fewest geometric pieces that still read. Built from parts with even gaps.
- **Letters:** geometric sans built on a grid with even stroke widths. The subject is *cut into* the letter
  (stripes, pips, notches) or the letter is built from the subject's geometric parts.
- **Composition:** a hexagon, square or circle, or no ground at all. Grid-aligned.
- **Scale:** the reduction makes these the best at 24 px. The gaps never drop below 10 px at 512.
- **Never:** outlines, texture, ornament, more than two inks plus the ground.

### Tubeworks
- **Palette:** two neon tube colours (hot pink, cyan, lime, amber, violet) on night (deep navy or black), plus the
  glow (a darker tint of each tube colour around it).
- **Line:** every line is a tube of even width (about 18 px at 512) with rounded ends and a thin white core down
  its middle. There is a glow halo behind each tube.
- **Shape:** continuous bent lines, as a sign-maker would bend glass.
- **Subject:** drawn as an outline in tubes. Its features are made from the fewest continuous bends.
- **Letters:** monoline neon script or sans built from one continuous tube where possible. The subject's part is
  one continuous bend of the letter.
- **Composition:** a night ground plate (a rounded rectangle or a circle) is always behind, as a sign's backboard.
- **Scale:** tubes thick enough to read at 48 px. At most about five separate tubes.
- **Never:** filled solid masses with no tube, hard angular facets.

## The art director's checklist (from the Paradise Bears pilot)

Every set gets one art-direction round before it goes to the owner. The pilot's corrections were the same few
mistakes, again and again. Hold every mark to these:

1. **The subject is that subject, not a cousin.** Check the silhouette against the real animal or thing. The pilot's
   misses:
   - a bear with a mane reads as a lion;
   - a long flat snout reads as a boar or a dog;
   - trailing swashes off a body read as tentacles;
   - an octagon head with triangle brows reads as a robot or an owl.

   Get the defining anatomy right (skull shape, muzzle length, ear placement, the hump, the beak, the horns).
2. **The subject letter is built, not decorated.** A part of the subject *becomes* a stroke, or the letter *becomes*
   the subject's form. Ears or a crown sat on top of a letter is a picture stuck on a letter. The letter must still
   read first at 48 px, so keep a counter.
3. **An ornament joins the letter's outline.** A crown, rays or ears that belong to a letter grow out of its strokes:
   one silhouette, one keyline. They do not float as a separate object.
4. **The two-letter mark is a designed monogram.** Shared stems, a true interlock, or a deliberate stack. Never one
   letter laid over another.
5. **Four distinct ideas.** The four marks of a set are four different ideas in one hand. Do not reuse the theme's
   motif for the dual unless it is clearly the strongest option.
6. **The action mark is big and clear.** The head fills the frame. Parts that compete (a paw over the face, a jaw
   against a fist) are separated so each has its own silhouette. Use fewer, bigger details: a fringe of many small
   tufts or teeth turns to noise at 48 px.
7. **Nothing swallows the letter at 24 px.** A splash, a burst or a sunburst sits behind or below the letter, smaller
   than it, and the letter's silhouette stays clean.
8. **Tell parts apart.** A claw is thick at the root and hooked. A feather is thin and straight. A fang is not a beak.
