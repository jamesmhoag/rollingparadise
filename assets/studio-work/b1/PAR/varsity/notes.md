# Varsity Works / PAR (Paradise Bears) / batch 1

Palette, four inks (the brief's maximum): royal `#1f4fb2` (p, the body and letters), gold `#f4b334` (a, the accent), cream `#f7eed6` (w, the light trim and muzzle), navy `#0d1a3a` (k, the outer keyline and the one shadow tone). Navy is the darkest ink and is always the outer keyline. Royal and gold come from the collegiate list, chosen for *Royal* Paradise Field and the resort's sun. I did not use the club's own colours.

Every shape has a double keyline: a cream trim about 6 px wide, then a navy outer line at about 16 px total, both built with mitred offsets (shapely `buffer(..., join_style=mitre)`). Where one form overlaps another inside a mark (the head over the shoulders, the head over the letter), the keyline is lighter: a 4 px trim and an 11 px total.

## Broad pass (ideas.svg)

There are 35 thumbnails: A1–A9 action, T1–T9 theme, S1–S8 subject, D1–D9 dual. The legend is on the sheet.

## Internal review

**Action**
- **A1 (roar, three-quarter head-on, shoulders bunched): goes forward.** It is exactly what the brief asks for: effort, jaw set, three-quarter head-on. It gives a compact, wide-shouldered silhouette.
- A2 (profile roar): dies. The brief asks for a three-quarter head-on view, and a profile loses the face at 48 px.
- A3 (paw swipe across the face): dies. The paw hides the face, and at 48 px the claws turn into noise.
- A4 (charge, head low): this one was close. It dies because the head gets small inside a big hump and the silhouette stops being compact.
- A5 (snarl over the shoulder): dies. The head is too small and the composition is asymmetric, which is not stable.
- A6 (sun ring behind): dies. The ring is a badge device that competes with the head. The sun belongs in the letter marks.
- A7 (jaws on a football): dies. It is a gimmick, and the prop reads as a mouth at small size.
- A8 (two paws up): dies. The silhouette is too wide, and two claw sets are too much detail.
- A9 (crown on the head): dies. A crowned animal is cute, and the crown belongs to the theme.

**Theme P**
- **T1 (the crown rises from the top bar) goes forward, combined with T2 (sun in the counter).** Royal and Paradise sit in one letter, and the P stays the largest thing.
- T2 alone, with sea stripes: in refinement the stripes made the sun read as a burger, so the stripes die and the sun survives.
- T3 (die-face bowl): dies. The pips break the letter's weight, and the dice idea is weaker than the town's name.
- T4 (palm stem): dies. Green would be a fifth ink, and a palm drawn in slab geometry fights the brief.
- T5 (resort tower): dies. It reads as a building, not a P.
- T6 (casino chip): dies. It is a badge that shrinks the letter.
- T7 (sunburst behind the P): dies. The rays crowd the silhouette at 48 px. It is kept as a counter detail instead.
- T8 (dice blocks): dies. It is not a letter.
- T9 (sceptre): dies. The stem is too thin, and thin lines are forbidden.

**Subject P**
- **S1 (head bursts through the bowl) goes forward.** It is the brief's own device ("bursts through"), and the P's silhouette survives.
- S2 (paw as the bowl): dies. A paw on its own reads as dog or cat.
- S3 (bear hugs the stem): dies. It is a picture stuck on a letter.
- S4 (claw slashes): dies. It is a cliché, the slashes are thin, and there is no bear.
- S5 (profile head as the bowl): dies. It is not a block letter.
- S6 (standing bear as stem and bowl): dies. The letter is lost.
- S7 (mouth as the counter): dies. It is too subtle at 48 px.
- S8 (ear and snout through the counter): dies. It is cute, not effortful.

**Dual PB**
- D1 (B's stem threads the P's counter): I drew it properly first (see the iteration log), and it died there.
- **D4 inverted (the B nests in the P's open lower right) goes forward.** It makes a compact, square, centred block, and both letters read at 24 px.
- D2 (stacked): dies. The letters become small and the mark too tall.
- D3 (ligature): dies. It reads as an extra bump on a B.
- D5 (on a die): dies. It is a badge.
- D6 (bear head between the letters): dies. The head becomes the largest thing.
- D7 (BP): dies. PB is the natural reading order.
- D8 (claw-slashed): dies. Thin lines.
- D9 (under a crown): dies. It repeats the theme mark too literally. The dual borrows only the sun.

## Refinement

- Kit: shapes are drawn as cubic Bézier paths. Symmetric forms are drawn as a right half and mirrored. The keylines are mitred offsets painted behind the art. Paint order: keyline, trim, body, shadow planes (navy), highlights (cream), cuts. Each mark is fitted to its own bounds inside 17…495.
- **Action:** a symmetric head-on head and shoulders, turned to three-quarter by a depth warp: each point is rotated 22° about a vertical axis with a z-field (an ellipsoid for the skull plus a bump for the snout). The snout and mouth therefore swing further than the ears, which gives real three-quarter parallax without redrawing each half. The face has heavy V-brows with navy shadow planes, angry gold eyes, two snarl wrinkles on the bridge, a cream muzzle, a navy open mouth with cream fangs, and jagged mitred cheek ruffs. The hunched shoulders end in chunky fur tufts. The light comes from upper left, so the far shoulder and the far deltoid carry the navy planes.
- **Theme:** a slab P (stem 92, bars 56, chamfered bowl, square slabs) crowned by three pip-tipped points behind the top bar, with a gold sun rising inside the counter.
- **Subject:** the same slab family, with a wider bowl. The counter is torn open into a navy hole, and a head-on version of the action bear bursts forward over the rim. The bowl's top-right corner is knocked loose (rotated 7° and thrown up and out), and a crack runs through the bottom bar.
- **Dual:** a royal P with a gold B nested under its bowl. The B passes under the P's bowl and over the P's stem (an over-under interlock), and the sun from the theme sits in the P's counter.

## Iteration pass log

**Round 1 (p1).** Action: the face reads, but the head was almost symmetric, so it was not yet three-quarter. The shoulders were a flat-bottomed box ("t-shirt"), the navy neck planes were huge and blackened the shoulders, and the forehead furrow was a thin stick, which breaks the never-thin-lines rule. **Changes:** turn raised from 16° to 22°. Shoulder base redrawn as chunky fur tufts. Furrow replaced by a V-shaped brow-knot plane. Internal keyline slimmed (trim from 6 to 3.5).

**Round 2 (p2/p3).** Action: the crescent deltoid shadows read as scratches or extra arms. **Change:** they became clean tapered planes, with a far-side rim plane. Theme (first draw): the counter was too small for the bowl weight, and the striped sun read as a burger. The crown's shadow facet read as a stray shard. **Changes:** bars thinned from 64 to 56, the bowl widened, the crown facet removed, and the stripes dropped in favour of a rayed half-sun.

**Round 3 (p4, s1).** Subject (first draw): the head just sat in the counter, so it was "a picture stuck on a letter". Then flying triangle shards made it worse: at 512 they rendered as hollow outlined confetti, because the double keyline eats small shapes. The leftover counter keylines made cream slivers beside the head. **Changes:** the counter was filled and replaced by a single jagged navy tear. Instead of confetti, one big piece of the letter (the bowl's corner) is knocked loose, and one chunky crack runs through the bottom bar. Now the letter itself is what breaks, and it still reads as P at 48 and 24.

**Round 4 (d1, three draws).** Dual: D1, the chain-link weave (the B's stem through the P's counter, the P's bowl through the B's counters), was drawn properly and failed. There were too many parallel bars, the counter gaps shrank to slivers, and window-clip seams showed as hairlines. The first nested version left a sliver of background between the two stems and had a long ugly diagonal at the B's waist. **Changes:** the B's stem now sits directly against the P's stem (no sliver), with no left slabs on the B. The waist notch was redrawn as a short V. The bowl was shortened so the B is tall enough for two readable counters. The weave clip now follows the P's bowl keyline, so no seams are left.

**Round 5 (p7/p8).** The sun rays were spindly when detached and became a spiky splat when attached. **Change:** detached but broader rays (about 0.35 rad wide), so the sun reads as a sun at 128 px and as a gold spark at 48 px. The theme crown's outer points crowded the P's top-right chamfer (a keyline tangent), so they were pulled in by 12 px. The sun was added to the dual's counter to tie it to the theme.

**Open doubts.** The bear is royal blue, not a natural colour; that is a palette choice within the brief, and the cream muzzle carries the read. At 24 px the subject and the dual are the weakest: the subject reads as a P with a light spot. The dual has a small jog where the B's keyline starts under the P's bowl.
