# Testing: every change comes with its tests

Requirements added on 15 December 2026, from the brief: *all changes require updating the tests, including writing new
ones, deleting obsolete ones and maintaining or updating the existing ones as the changes require.* These hold for
every change to the game, its content, its tuning or its requirements, by anyone (people or Claude), in every sport and
system. A change is not done until `npm test` passes on it.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it; **Review** means the person
reviewing the change checks it.

## The rule

| ID | Requirement | Check |
| --- | --- | --- |
| TS-1 | **New behaviour, new checks.** Every change that adds or changes what the game does adds or updates the checks for it in `tests/`, in the same change. Each check names the requirement it covers (its ID, as the rest of the tests do), and the requirement is written in `docs/` (or the project's requirements) before or with it. | Review · Auto (TS-4) |
| TS-2 | **Obsolete checks deleted.** When a requirement is withdrawn, replaced or renumbered, the checks that cite it are deleted or rewritten to the requirement as it now stands, in the same change. A check is never kept "for now" against something the game no longer means to do. | Auto (TS-4) · Review |
| TS-3 | **Existing checks maintained, never loosened to pass.** A change that makes a check fail either fixes the code (the check found a bug) or, if the requirement itself changed, updates the requirement and the check together and says so in the commit. Widening a threshold, raising a time limit, picking another seed or skipping a check just to make it pass is not allowed. | Review |
| TS-4 | **The tests cite real requirements.** Every requirement ID a test cites is defined in `docs/` (a range such as "FR-1 … FR-3" defines each ID in it). `tests/requirements.mjs` fails on any that is not. | Auto |
| TS-5 | **Same answer every time.** No test uses `Math.random`, waits on `setTimeout`/`setInterval`, or checks a time measured on the clock. Ids are counted, chance comes from a seed (`util.js RNG`), promises are awaited. Timings may be printed, marked "not a check". `tests/determinism.mjs` fails on any of these. | Auto |
| TS-6 | **Rules, not rates.** A test checks what must always hold: the rules, the invariants, the same seed playing the same game, nothing lost. How often things happen over many simulated games (goals a match, hit rates, how long a show runs, how often a line lands) is the tuning's: it is printed by the sport's report (`npm run report:<sport>`, `tools/reports/`), not held to a band in a test. Averages are reported, not tuned away (docs/VARIETY.md). | Review |
| TS-7 | **Counts follow the content.** A test that needs how many clubs, teams, settings or entries there are reads it from the content's own lists, not a number written into the test, so a league that grows is checked as it is. | Review |
| TS-8 | **Fast enough to run on every change.** `npm test` runs the files several at once. A file has a budget of 30 seconds; one still running at 60 s (`RP_TEST_LIMIT`; 180 s for now, until the files listed over budget on 15 December are cut down) is stopped and failed, by name, and the files over 30 s are listed after every run as needing cutting down (TS-12). A slow test is a broken test: it is fixed by checking less work, never by raising the limit. | Auto · Review |
| TS-12 | **Check the code, not a playthrough** (15 December). Each check tests the function or the piece that carries the requirement, on the smallest input that exercises it, and the integration checks put a few pieces together the way the game does. A test never plays a game through to see what happens in it, never draws a match frame by frame, and never plays more games than the rule needs: a rule about every play is checked on the plays of a few short games (Globall's checks play six-minute halves: the rules are the same every minute), a rule about the picture on a few moments of each kind of play, and a rule that needs a rare thing (a red card, a shootout) on the first seed that has one. Where the game keeps a record, the test writes the record it needs (a club's results) rather than playing the games that would make it. Test storage is a new player's (`tests/fixtures.mjs memStore`: the browser's first day is today), so a run never replays a season of league history. `node tools/testprof.mjs tests/<file>.mjs` shows where a file's time goes. | Review · Auto (TS-8) |
| TS-13 | **A change runs the tests it touches** (15 December). `npm run test:changed` runs only the test files a change can affect, worked out from what each test actually ran, not from what it imports (nearly every test imports the run, so imports would pick almost all of them). A full run (`npm test`) records, for every test file, which functions of the game's code it ran (`tools/cov-hook.mjs`, whether each ran, not how often), and keeps a copy of the code as it was (`.cache/impact/`, not committed). A changed run compares the code now with that copy line by line and runs: the tests that ran a function a changed line is in; every test that loaded a file whose top-level code changed (a table, a constant, the tuning); the tests that cite a requirement ID on a changed line of `docs/`; any test file that changed; and all of them for a change to the runner, the selection or the packages, or to a file it has no map for. Code a change touched that no test runs is listed as untested (TS-1: a check is missing). The guards (`syntax`, `requirements`, `determinism`, `dupes`) always run. The whole suite runs before a merge to main and before publishing (`npm test`, `npm run predeploy`), and that run brings the map up to date. | Auto · Review |
| TS-14 | **The same standards everywhere** (15 December). TS-6, TS-11 and TS-12 hold for every test file in the project, not only the sports and the Book: the chips, the bouts, the shop, the opponents, the animation, the calendar. A floor entered for what else is on it (its boss, chips, shop or trades) has its Book priced blind round short games (`tests/fixtures.mjs quickFloors`); a test about the Book's props plays its games. A check that needs a game to play long enough for something (wear, a season's table) plays it as long as that takes and no longer, with the wear or the length scaled in the tuning so the rule still holds (Grid Iron's `tirePlay`, Kickball's innings for a season's table). | Review |
| TS-9 | **Content kept with the checks.** New content that a check covers (a club, a tuner setting, a text key) comes with what the check asks of it in the same change: its mark and studio picks (`node tools/studios.mjs`), its hover (`help.tuner.*`), its text. | Auto (marks, fieldhelp, text) |
| TS-10 | **Before publishing.** `npm run predeploy` runs `npm test` and checks the commercials' frames are current (`tests/reels.mjs`, TV-16); after changing anything a commercial shows, `npm run reels` and commit `assets/tv/reels.bin`. | Auto |
| TS-11 | **No test looks at a picture.** A test reads what a frame is drawn from, as data: the beats, the shot the channel notes it is on, where it put the ball and every player (`tests/frames.mjs`), a camera's place, a dissolve's progress, the stinger's, the cloth of a flag. Two frames are the same when they are the same shot with everyone in the same place. A test may draw a frame to catch drawing code that throws (a smoke test: it never judges the picture). What can only be judged by looking (the six tones, a shadow's tone, where a graphic sits, a card with no blank band, the kit maker's pictures, a head's size on the picture, the graphics never over the action) is a **Lab** check, done by eye. `tests/determinism.mjs` fails on any test that reads a picture's pixels; the one exception is TV-16's, whose data is itself frames (the commercials' file), and says so on its line. | Auto · Review |

## Where things are

- `tests/`: the checks, run by `npm test` (`tests/all.mjs`). `npm test -- chips sim` runs only those files;
  `npm run test:changed` only the ones a change touches (TS-13).
- `tools/reports/`: the balance reports and the Book's calibration (`npm run report:<sport>`, `npm run report:book`). They
  print; nothing in them passes or fails.
- `tools/audit/`, `tools/balance.mjs`, `tools/trace.mjs`: the balance audit and the developer's scripts.

## For a change, in short

1. Write or update the requirement (`docs/`, with its ID).
2. Write or update the checks that cite it; delete the ones it makes obsolete.
3. Run `npm run test:changed` while working (the tests your change touches, TS-13), and `npm test` before a merge to main.
4. If a check fails: fix the code, or, if the requirement changed, change the requirement and the check together and
   say so in the commit message. Never loosen a check to get it through.

## Checks that are looked at (Lab), not tested (15 December)

These requirements are about how the picture looks, so they are checked by eye in the TV lab (`npm start`, `tv.html`)
and by the review tools, not by `npm test`; the test only draws them, to catch code that throws: TV-6 (the six tones,
a shadow a tone down, a lit figure), GB-16 (the match display and LIVE in their corners), DK-1 (the studio wall alive),
DK-3's placing, BX-3 (no blank band across a card), GT-4d's Kit maker pictures, BR-6's picture, AN-11 (a round head's
size on the picture), A-6's closer single, A-4's clipping on the picture, ED-1's bank shots looking different, GB-25 (marks landing ahead, beside and behind: the angles are the sim's, the shares in `npm run report:globall`), GB-26
(the ball ahead of a dribbler and shielded from his marker), and A-13
(graphics never over the action: `node tools/ui-cover.mjs all`). A-13 is the first to move back to a test once every
overlay notes the box it draws in.
