# Varsity Works · Neon Wolves (NEO) · batch 1

Subject: wolf. Town: Neon (Neon Dome, a dark-kit Grid Iron club). Letters: N, N, NW.

## Palette
Four inks, collegiate: royal `#2452c4` (body, letters), cream `#f5ecd6` (the wolf's pale mask, the lit tube),
gold `#f2ae2e` (the light inner trim on every mark, eyes, glints), navy `#0e1631` (the darkest: outer keyline and
the single shadow tone). Royal and gold under a navy night is our reading of "Neon": a lit sign at night, kept
collegiate, not fluorescent. Double keyline throughout: 6 px gold trim inside 10 px navy, mitred (mitre limit 2.6).

## Town theme
Neon is a night town: lit glass-tube signs, and the Neon Dome. Theme marks take the sign trade (channel letters,
tube, electrodes) and the stadium (the dome). The wolf is left out of both.

## Broad (ideas.svg, rows: action, theme, subject, dual; 8 each, left to right)
- Action: 1 head-on snarl · 2 profile lunge · 3 howl, head thrown up · 4 head before a moon · 5 head with claws up
  · 6 head in a shield · 7 three-quarter bite · 8 the pack's eyes in the dark.
- Theme: 1 neon tube bent through a channel letter · 2 marquee bulbs · 3 N on the dome · 4 N with a bolt · 5 N on a
  sign board · 6 N over a night skyline · 7 floodlit N with rays · 8 bevelled steel channel letter.
- Subject: 1 the right stem rises into a howling head · 2 the diagonal as a fanged jaw · 3 stems end in ears ·
  4 claw slashes through the N · 5 head bursting through the counter · 6 tail wrapped round the stem · 7 the
  diagonal as a lunging snout · 8 the N as the face, counters as eyes.
- Dual: 1 shared-stem ligature |\|\/| · 2 N stacked over W · 3 N inside W · 4 dome-capped ligature · 5 W as a bite
  with fangs, N above · 6 roundel patch · 7 offset interlock · 8 one neon tube bent as NW.

## Internal review
Forward:
- Action 1 (head-on snarl). The brief asks for effort, jaw set, close to head-on; it fills the frame and keeps a
  compact, wide-shouldered silhouette (the ruff gives the shoulders). Light from the viewer's right for planes.
- Theme 1 (tube in a channel letter). The truest "Neon": the material and the trade of the town in one object, and
  the block slab N stays whole. Its tube drops out at 48 px and the N still stands.
- Subject 1 (stem into a howling head). The stem *becomes* the neck: built, not decorated, one silhouette. The
  howl is the wolf's own gesture and is a different idea from the snarl.
- Dual 4 merged with 1 (shared-stem ligature cut to the dome). A designed monogram with a true shared stem, and
  it brings the town's other half (the Dome) so it does not repeat the theme's tube.
Killed:
- Action 2/7 profile and three-quarter lunge: long-snout profiles drift to dog; the brief wants it close to head-on.
  3 the howl is kept for the subject letter instead. 4 moon: a picture behind a head, and a cliché. 5 claws compete
  with the face (checklist 6). 6 a shield is not our job here, it shrinks the head. 8 too abstract for the bar.
- Theme 2 marquee bulbs: Broadway, not neon; dots go to noise at 48 px. 3 N on a dome: the dome is better used in
  the dual. 4 bolt: electricity, not the town. 5 board and 6 skyline: a backing that competes with the letter
  (checklist 7). 7 rays: a sunburst cliché. 8 bevel: needs gradients we never use.
- Subject 2 jaw diagonal and 7 snout diagonal: the N stops reading as an N at 48 px. 3 ears on stems: ears sat on a
  letter (checklist 2). 4 slashes: decoration. 5 head through counter: a picture stuck on a letter; kills the counter.
  6 tail: reads as a bracket. 8 counters as eyes: cute, not effort.
- Dual 2 stack: one letter laid over another. 3 N in W: overlay, not interlock. 5 bite: the fang idea fights the
  action mark for the same detail. 6 roundel: a patch, the letters shrink. 7 offset overlay: not a monogram.
  8 neon tube NW: repeats the theme's motif (checklist 5).

## Refine
All paths are generated in a scratch script (Python + shapely): cubic Béziers sampled to polygons, symmetric forms
built from the right half and mirrored, layers painted keyline → trim → body → shadow planes → highlights → details.
The two keylines are offsets of the union of the art, so every ornament shares one silhouette.

## Iteration log
- Action v1: the muzzle was short, the pale mask a round bib and the far cheek had a stroke-like shadow: it read as
  a cat or a raccoon. Redraw v2: a long narrow muzzle carried down to a nose low in the face, a narrow chin, the ruff
  swept down into the jaw, the mask made as the head cut by a fur line, the royal bridge kept down the muzzle. v3:
  the split navy half-bridge read as a skunk stripe and the four snarl wrinkles as cat whiskers. Bridge made whole;
  one wrinkle per side; the fur line now rises in a V from the muzzle out to the cheek tufts, so the mask reads as a
  wolf's and not as a straight bib.
- Theme v1: the shadow planes crossed the diagonal and looked dirty; the tube was thin and off the centre of the
  diagonal. v2: one shadow plane (the right face of each stem), the tube re-routed so it sits inside the diagonal,
  given a gold glow round a cream core in a 44 px navy channel. The channel's mitred corner threw a spike out through
  the keyline at the top left; corners of the channel rounded (a bent tube is round anyway).
- Subject v1: a thin, fox-like snout on a narrow neck; mouth unreadable; head smaller than it needed to be. v2:
  the head drawn level and tipped back 52° about the nape, wider skull, deeper muzzle, the stem kept full width as
  the neck. v3: lower jaw dropped so the open howl shows, a fang top and bottom; the throat shadow (it had wound
  the wrong way and vanished) redrawn as one big plane; the two nape tufts plus ear read as a crown of spikes, so cut
  to one ruff tuft.
- Dual v1: the W's middle apex sat too high and wide (it nearly read NM); the gold cupola was a four-point star,
  reusing the theme's glint. v2: apex lowered to a proper W, the star replaced with the dome's lantern. v3 tried a
  full roof band springing over the letters: the dome read at once, but the band closed every counter and at 24 px the
  mark was a blob (checklist 7). Reverted to v2 with the cream rim dropped (it was a stray stripe on two stem tops)
  and the lantern cut smaller.

## Art direction round
Seen cold, against points 1–8:
1. Subject is a wolf: the action mark has a wolf's skull (broad crown, tall triangular ears set wide, cheek ruff,
   long muzzle, low nose). The first draft failed this (cat/raccoon) and was redrawn. The howl is a canine profile
   with laid-back ears and a deep muzzle; with the single nape tuft it no longer reads as a fox.
2. Subject letter is built: the stem is the neck, no ear-hat; the N's counters stay open and the N reads at 48.
3. Ornaments share the outline: the glints, the lantern and the head are all inside the one double keyline.
4. Dual is a designed monogram: a shared stem, not an overlay.
5. Four ideas: snarl, neon tube, howl, dome. The dome is deliberately not the tube.
6. Action is big and clear: the head fills the frame, no paw, the four teeth are big; the ruff is three tufts a side,
   not a fringe.
7. Nothing swallows a letter: the glints are smaller than any stroke-length and sit at the corners; the roof band that
   did swallow the dual at 24 px was taken out.
8. Parts told apart: fangs are cream, pointed and hooked inward; ears are triangles with navy hollows; the brow is a
   hard plane, not a stripe.
Weakest mark: the dual (redrawn in this round, see v3 → revert). Still unsure: whether the dome reads as the Neon
Dome rather than a capitol cupola for a stranger; the letters carry the mark either way.
