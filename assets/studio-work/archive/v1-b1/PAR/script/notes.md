# Banner & Script · PAR Paradise Bears · batch 1

Subject: bear. Town: Paradise (Royal Paradise Field, the Rolling Paradise resort).
Palette, old-ballpark, three colours plus the ribbon's cream ground:

| key | ink | role |
| --- | --- | --- |
| p | navy `#1f2d50` | bear, outer edge, drop shade under red |
| s | red `#b8292f` | letters, mouth, drop shade under navy, trail stripes |
| a | gold `#e3a83c` | muzzle, inner ear, the Paradise sun |
| w | cream `#f4e7c9` | the ground keyline (8 px), pinstripes, teeth, claws, plane separations |

There is no fifth ink. The cream ground keyline sits outside every mark, with a 5 px navy edge outside it so
the cream holds on a light page. Every letter carries a 7/8 px drop shade, which is the oldest ballpark-script trick.

## 1. Broad pass (`ideas.svg`)

There are 32 roughs, 8 per kind: A1–A8, T1–T8, S1–S8 and D1–D8.

## 2. Internal review

**Action**
- **A1 goes forward:** a 3/4 charge with the mouth open and the ruff swept back into swashes, plus speed lines. It is the brief word for word: in motion, three-quarter, with the trailing part as the swash, horizontal.
- **A3 is folded into A1:** the forepaw swipe. It gives a second action beat and brings the claws in front of the face. Kept as the reaching paw under the jaw.
- **A2 dies:** the head-on roar is static, symmetric and square. It is the opposite of "horizontal and dynamic".
- **A4 dies:** bursting through a banner. The banner turns into a badge with corners, and it hides the shoulders.
- **A5 dies:** the snout-down bull rush reads as a boar or a bull before it reads as a bear.
- **A6 dies:** a head over a swoosh is a head with a picture stuck on, not motion. The underline belongs to the letters.
- **A7 dies:** looking back over the shoulder. The motion reads backwards against the trailing lines.
- **A8 dies:** a ball in the jaws is a joke mark and needs a brown ink we do not have.

**Theme P** (Paradise: resort, sun, water, royal)
- **T1 + T8 go forward:** a script P with the setting sun in the bowl. T8's striped water is merged into T1's sun, and T5's pinstriped ribbon goes into the swash. Sun-over-water is the single truest picture of a resort town, and it reads as a coloured dot even at 24 px.
- **T2 dies:** the palm-frond swash goes limp as a swash and needs a green we do not carry.
- **T3 dies:** a crown on the entry. "Royal" is in the stadium's name but not in the town's, and a crown pulls the P upright and static.
- **T4 dies:** the dice P is blocky geometry, which the studio never does.
- **T6 dies:** neon is Tubeworks' language, not ours.
- **T7 dies:** the roulette-wheel bowl is a busy target that clogs at 48 px and makes the casino louder than the town.
- **T5 is merged:** only its pinstriped ribbon survives, inside the swash of T1.

**Subject P**
- **S1 + S2 go forward as one idea:** the P *is* the bear lunging. The bowl is the head in profile, the stem is the neck and body, and the tail swash is the foreleg ending in a clawed paw. This puts the subject's part in the swash, as the brief asks.
- **S3 dies:** a full-body bear as the stem is a mascot standing beside a hook, not a letter.
- **S4 dies:** a paw print in the counter is a picture stuck on.
- **S5 dies:** a claw-mark P loses the bear and reads as a gash.
- **S6 dies:** ears on the bowl with a face in the counter is cute, not driven.
- **S7 dies:** a head inside the counter is a picture stuck on.
- **S8 dies:** a ruff-tail swash is too abstract to say "bear" without the head.

**Dual PB**
- **D1 goes forward with D7:** a joined script P and B on one swash that sweeps back under both, plus D7's sun rising behind the pair (theme technique). The two letters are the same width class, so they sit as a word mark without needing to interlock hard.
- **D3 dies:** the shared stem PB ligature reads as a B alone at 48 px.
- **D2 dies:** stacked letters in a ribbon are vertical, and the brief wants horizontal.
- **D4 dies:** a bear head in the B's bowl. The subject already has that idea, and two heads in one set dilute it.
- **D5 dies:** blocky slabs.
- **D6 dies:** a roundel is a badge.
- **D8 dies:** claw-mark tails. Same reason as S5.

## 3. Refinement

Everything is generated from centrelines with a variable-width brush (thin upstrokes, fat downstrokes, slant
about 14°, round ball terminals). Filled shapes are careful cubic Béziers. Keylines are true offsets of the
union (shapely buffer), never strokes. The layer order is:

navy edge → cream ground → drop shade → body → plane separations → features → over-crossings.

- **Theme P:** a hairline entry from a ball terminal swells into the bowl, with its heaviest weight on the
  right-hand downstroke (50 px). The stem is 60 px at its belly. The foot loops left and returns as a 26 px
  swash that runs under the bowl and tapers to 14 px. The crossing at the stem foot gets its own cream keyline,
  so the over/under is legible. A 4 px cream pinstripe runs down the swash (the ribbon). The sun is a gold
  disc cut by three water bars.
- **Subject P:** a navy letter with a red shade. The head is a broad skull with a short blunt muzzle, a small
  deep-set eye under a heavy brow, and a round ear tucked behind the crown with a cream crescent. The gold
  muzzle plane has its back edge drawn as a curve, not a straight cut. A cheek line marks the jaw plane. The
  swash thickens from 16 to 44 px as it becomes the forearm, and the paw carries three hooked cream claws
  with their own navy contour.
- **Dual PB:** P in red with a navy shade, and B in navy with a red shade. The B's lower bowl runs out into
  the long swash, which sweeps back left under the P to an 18 px tip with a pinstripe. Where the B meets the
  P it carries a cream keyline. The gold sun (r 170) stands on the swash as its horizon, cut by three cream
  bars.
- **Action:** a navy bear in three-quarter profile with a far ear and a near ear. The shoulder hump rises
  behind the head, and the ruff becomes three tapering swash tails, each with a red trail stripe cut on a
  forward-leaning diagonal. The jaw is open with red inside, curved upper and lower canines, and a gold
  muzzle and chin. The forearm reaches forward under the jaw to a paw with hooked claws.

## 4. Iteration log

The previews were rendered with `studio-art.mjs preview` (p1, p2) and with raw 512 renders between them.

**Theme P**
- **r1:** the stem's top poked above the bowl stroke as a notch. The foot loop's counter was tiny and pinched,
  which would clog at 48. The swash merged into the stem with no over/under. The sun's edge was clipped by the
  letter.
  → Redrawn: the loop was enlarged and opened, the swash was split from the loop and given its own cream
  keyline where it crosses the stem, and the sun was shrunk to r 35 and moved off the counter wall.
- **r2:** a drop-shaped stem tip still showed inside the bowl stroke, because the shade outlined it.
  → The stem now starts inside the bowl stroke's thickness (y 86, 14 px), so the junction is one continuous
  shape and its shade is continuous too.
- **p2:** the letter reads at 24 px. The sun survives as a dot down to 48.

**Subject P**
- **r1:** a long narrow head with a far-forward eye read as a rat, and the bowl read as "a head on a stick".
  The claw-mark swash was a mess.
  → Thrown out and redrawn. The head now has a broad cranium, a short blunt muzzle and a big nose. The bowl
  contour is the head. The swash became the foreleg (S2), as the brief puts the subject in the swash.
- **r2:** the gold muzzle was a straight-edged wedge that read as a beak. The claws blobbed into the cream
  ground. The ear had a flat cut base. Three parallel fur lines read as gills.
  → The muzzle's back edge is now an S-curve. The claws have their own 4 px navy contour inside the ground.
  The ear is tucked behind the skull with a cream crescent. The fur lines were cut down to one jaw-plane line.
- **r3:** the mouth was a thin red line that merged into the shade.
  → It was redrawn as a tapering stroke along the gold's lower edge.
- **p2:** the bear and the P both read at 128. At 48 the head-and-hook silhouette still says P. At 24 it is a
  blob with a head, which is acceptable for a letterized mark.

**Dual PB**
- **r1:** the B's ball entry landed on the P's bowl joint and created a cluttered tangent. The B's stem spiked
  above its upper bowl. The swash tip was 14 px before scaling, so it would fall under 14 after fitting.
  → The B entry was moved and shortened, both stems now start inside their bowl strokes, and the swash tip
  was raised to 18 px.
- **r2:** I first tried the sun inside the B's lower counter, but it was cramped and clipped.
  → I replaced it with a large sun rising *behind* the pair on the swash horizon. It gives the theme without
  shrinking either letter, and it holds the pair together as one horizontal shape.
- **p2:** PB reads at 48. On the TV greens the sun and the letters sit close in tone. That is noted, but the
  letter edges keep their cream keylines, so the forms survive.

**Action**
- **r1:** the ruff was a zigzag of star spikes, more crown than fur. The head sat on the body like a mask
  inside a full cream outline. The forearm was a plank. The open mouth showed the background.
  → Rebuilt. The tails are now variable-width swash strokes, the head joins the body with no full keyline,
  the forearm is a tapered limb, and the head silhouette now encloses the mouth.
- **r2:** the mouth gap still showed cream at the front, and the speed lines were detached sausages.
  → The head and jaw paths were redrawn, with the head ending at the upper lip and a separate lower jaw. The
  mouth is a filled red cavity. The free speed lines were dropped in favour of red trail stripes inside each
  tail. That way the motion lines are part of the swash, so they don't float as separate debris.
- **r3:** the jaw opened wider and the canines are curved. A navy fill closes the cream wedge between the jaw
  and the arm. The cheek became a jaw-plane line with two swept-back tufts. A trial nape line was removed
  because it read as a bracket. The stripe ends changed from vertical cuts to a forward-leaning diagonal.
- **p2:** at 128 it is clearly a roaring bear on the charge. At 48 the gold muzzle and the ears carry it.

## Open doubts

- **Action:** the long forearm makes the mark read close to a "flying bear" rather than a strict
  head-and-shoulders crop. A tighter crop with the paw raised beside the jaw is the next thing I would try.
- **Subject P:** the solid head-bowl has no counter, so at 24 px the P depends on the entry hook and stem.
  It is legible but not effortless.
- **Dual:** the large sun behind the letters gives the PB a wider gold field than any other mark in the set.
  It reads as a badge-free shape, but it is the busiest of the four.

## Art direction round

The art director's notes were:
- Theme: keep it.
- Dual: tame the sun.
- Action: below the bar, because the tails read as tentacles and the forearm is awkward.
- Subject: at 48 px it reads as a bear first, not a P.

Previews: p3 (`studio-art.mjs preview`), with raw 512 renders between passes. The v1 files are kept in the
studio scratch for reference.

**Theme P:** unchanged.

**Dual PB:** the sun went from r 170 at the letters' centre to r 146, set lower (centre 276,262). It now sits
entirely inside the pair's silhouette. Its left arc shows inside the P and its right arc inside the B's lower
counter, and it no longer widens the outer shape. One trial went to r 122, but the sun then hid completely
behind the letters and read as a gold box, not a sun. I rejected it. At 48 px and on the TV greens, the PB now
leads and the sun is a warm field behind.

**Action:** rebuilt from scratch as a tighter crop. The bear head is now a shared drawing (`bearhead`), so the
action and subject heads are the same animal.
- **r1:** one broad swash plus a raised paw. The swash came out as a straight-edged cape/manta wedge, the red
  band collapsed to a hairline on its edge, and the claws fanned out radially like fingers held over the mouth.
- **r2:** the swash was rebuilt as a hump plus a variable-width brush stroke. The paw moved forward and right,
  beside the jaw, not over it, and the claws became short forward hooks. But the hump-to-stroke join stepped,
  and the arm's round start cap stuck out under the chest.
- **r3:** the swash became one hand-drawn silhouette. The back line runs from behind the ears down into a
  long tail that flicks up at the tip, and the chest line sweeps back to meet it. A broad red ribbon band
  with cream pinstripes runs down it and tapers to a point in the tail. The arm's layer order was fixed so
  it carries a cream keyline across the swash and the chest, which reads as a raised forearm with the elbow
  at the bottom of the crop. Two cream flow streaks in the upper swash say "fur swept back" rather than
  "fin".
- **Result:** at 128 px it is a roaring bear head and shoulders with a raised paw and one ribbon swash.
  Nothing reads as tentacles. At 48 px it is the head, the gold muzzle and one red streak trailing back.

**Subject P:** I took the art director's second route, a strong script loop that the head breaks out of. The P
is now the theme P's skeleton: an entry ball, a bowl loop with a real open counter, the stem, the foot loop,
and the tail swash as the foreleg and paw.
- **r1:** the bear head at 0.6 scale sat on top of the bowl like a puppet perched on it.
- **r2:** at 0.7 scale, set lower into the bowl's top-right, the jaw closes the counter's top-right corner.
  But the back of the skull showed as a hard vertical cut.
- **r3:** a swept-back ruff (a tapering stroke, 66 px down to 5 px) now runs from the back of the head along
  the top of the bowl. It hides the cut and gives the head motion out of the loop. The head carries a cream
  keyline over the letter, so the P's strokes stay continuous behind it.
- **Result:** at 48 px and on the TV pixels the counter is open and the P reads first, with the head as a
  bump on its shoulder. At 24 px it is still a P with a knob, not a bear.

**Still open:** the action's forearm keeps a rounded elbow at the bottom edge of the crop. It reads as an
elbow, but a harder crop through the arm would be cleaner. The subject is now the tallest mark, using
almost the full 16…496 height.
