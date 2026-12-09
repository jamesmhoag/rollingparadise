# A studio's run (GT-6n)

How one studio works one club's set in one batch, in a fresh context. Read `docs/STUDIO-BRIEFS.md` first: the
assignment, your own studio's brief, and the art director's checklist at the end.

1. **The club.** The prompt names the club's key, its town, its subject and its letters. To get a feel for the town,
   look up the club in `js/content/gridteams.js` (Grid Iron) or `js/content/teams.js` (Kickball): its stadium and
   colours. The town's theme is yours to interpret. Do not open any other studio's folder under
   `assets/studio-work/`, and do not study the game's existing marks for this subject.
2. **Letters.** The theme letter and the subject letter are the town's initial (the first word of the town). The dual
   is the town's initial plus the name's initial, in whichever order and construction works best. If both initials
   are the same letter, make a true doubled monogram.
3. **Style sheet, then broad, then review, then refine, then iterate**, as the briefs say:
   - `style.svg`: your look for this club, done first.
   - `ideas.svg`: at least eight genuinely different roughs per kind, risky ones included.
   - `notes.md`: the internal review, the refinement and the iteration log.
   - The five marks: `action.svg`, `head.svg`, `theme.svg`, `subject.svg`, `dual.svg`.
   - `set.json`, as in `tools/studio-art.mjs`'s header ("about" has one line per mark).
4. **Draw well.** Generate the paths with a script kept in the scratchpad folder the prompt gives you, never in the
   repo. Use careful cubic Béziers. Mirror the halves of symmetric forms. Paint in layers: keyline, body, shadow,
   highlights, cuts.
5. **Look at what you made.** Run `node tools/studio-art.mjs check <your folder>` and
   `node tools/studio-art.mjs preview <your folder> <scratch png>`, then open the PNG with the Read tool. Critique and
   redraw. Do at least two real redraws per mark. Hold the set to the bar in the briefs: would a major-league club buy this?
6. **The art-direction round.** Before you finish, hold all five marks to the art director's checklist (points 1–8)
   as if you were a stranger seeing them for the first time. Redraw whatever fails, at minimum the weakest mark. Add
   an "Art direction round" section to `notes.md`.
7. **Touch nothing else in the repo.** Write only into your own folder.
8. **Reply in ONE short line**: `done <batch>/<club>/<studio>`, plus at most a few words on anything you are unsure of.
   The notes hold everything else.
