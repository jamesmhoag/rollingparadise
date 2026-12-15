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
| TS-8 | **Fast enough to run on every change.** `npm test` runs the files several at once, each with a time limit (`RP_TEST_LIMIT`, 1200 s): a file over it is stopped and failed, by name. A check that needs a game with something in it (a shootout, a break between periods) finds the first seed that has one, or plays a few fixed seeds; never hundreds of games. The slowest files are listed after every run, so a slow one is seen and cut down. | Auto · Review |
| TS-9 | **Content kept with the checks.** New content that a check covers (a club, a tuner setting, a text key) comes with what the check asks of it in the same change: its mark and studio picks (`node tools/studios.mjs`), its hover (`help.tuner.*`), its text. | Auto (marks, fieldhelp, text) |
| TS-10 | **Before publishing.** `npm run predeploy` runs `npm test` and checks the commercials' frames are current (`tests/reels.mjs`, TV-16); after changing anything a commercial shows, `npm run reels` and commit `assets/tv/reels.bin`. | Auto |

## Where things are

- `tests/`: the checks, run by `npm test` (`tests/all.mjs`). `npm test -- chips sim` runs only those files.
- `tools/reports/`: the balance reports and the Book's calibration (`npm run report:<sport>`, `npm run report:book`). They
  print; nothing in them passes or fails.
- `tools/audit/`, `tools/balance.mjs`, `tools/trace.mjs`: the balance audit and the developer's scripts.

## For a change, in short

1. Write or update the requirement (`docs/`, with its ID).
2. Write or update the checks that cite it; delete the ones it makes obsolete.
3. Run `npm test` (or `npm test -- <the files you touched>` while working, then all of it).
4. If a check fails: fix the code, or, if the requirement changed, change the requirement and the check together and
   say so in the commit message. Never loosen a check to get it through.
