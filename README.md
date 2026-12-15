# Rolling Paradise

Gamble your way to the top.

A roguelike dice-and-chips duelling game set in the Royal Paradise Hotel & Casino. Pick a Roller, win bouts by
depleting your opponent's Worth before they deplete yours, spend and wager your winnings between bouts, and climb
four floors to the Paradise Ascent.

## Play

The game is plain HTML, CSS and JavaScript modules. There is no build step.

```sh
npm start          # serves the folder at http://localhost:8080 (any static server works)
```

Browsers do not load JavaScript modules from `file://`, so open it through a server, or enable GitHub Pages for
the repository and play it there.

Hover anything — every chip, die, trick, number and button explains itself.

## Deploying

There is still no build step: deploying is publishing the folder as it is (GitHub Pages, or any static host). Before
you publish:

1. **`npm run predeploy` passes.** It runs `npm test` (every check) and checks the commercials' frames below are current.
2. **The commercials' video is current.** The Sports Book's commercials (every spot and the station's promos) are not
   drawn in play: they are played from frames drawn ahead, `assets/tv/reels.bin` (TV-16, `js/ui/channels/adreel.js`).
   **After changing anything a commercial shows** (its shots, words, timing or colours; a drink, die, coat or wallet
   it films; the sports behind it; the fonts), **run `npm run reels` and commit the new `assets/tv/reels.bin`**. It
   draws them in a headless browser (Playwright's Chromium: `npx playwright install chromium` once), takes about ten
   minutes, and is about 4 MB. `npm run predeploy` fails until it is done (`tests/reels.mjs`), naming each commercial that has
   changed: a commercial changed without it would air as it was before. (The sports' trailers, and any spot that
   does not draw the same picture twice, are drawn live and need nothing.)
3. **Served over http(s).** The game loads JavaScript modules, the commercials' file and its workers (the Sports
   Book's games are played on other cores, TV-18: `js/sport/worker.js`, a module worker) from its own folder, so it
   must be served, not opened from `file://`. A host that compresses files on the way is fine.

## The loop

1. **Choose a Roller**: Owl the Hustler, Fox the Rascal or Hog the Technician. Each has different per-turn limits, rewards for holding
   back, and position shape.
2. **Intro bout** on house chips earns your 200¢ welcome stake.
3. **Each floor**: walk the floor plan to the Diesmith, Dice Shop, Trick Trader, Chip Exchange, Lounge and Sports Book (coupons in your
   wallet's ticket fold are exchanged there for what they name; a membership gets you the shop's discount), then
   sit at a table.
4. **Commit**: tilt the bout and lay out your position. Each table has a wager of its own to sit down; what you leave
   in your purse is yours even if you lose. A table is played once, win or lose.
5. **Bout**: each turn has three steps, taken by both Rollers together. **Draw** tricks onto your Run, **roll** dice
   (or flip chips) in one throw and put them on tricks, then **bid** chips to play them. You see each of your
   opponent's steps only after you lock in your own. Then the House calls each effect type and resolves every trick.
6. **Settle**: take winnings and a die, two dice, or glean a trick. Play your two tables (or win a Double Down) and
   the High Roller sits down: that one is all in, and they match you. Play them and the stairs open; beat them and
   you climb with their crown.
7. **After floor 4**: the Penthouse, then the Paradise Ascent, a ladder of remnant builds with no shops or wagers.
8. **Exit through the Gift Shop** whenever you want to cut your losses. Jackets you buy there stay unlocked.

## Build mode

**Build** on the main menu edits the game's content (classes, tricks, chips, dice, shops, floors, text) field by field.
Changes are live in your browser straight away, so you can play with them. **Export** downloads `overrides.js`: put it at
`js/content/overrides.js` (or run `npm run merge-content -- overrides.js` to merge it with changes made elsewhere) and
commit it to make the changes part of the game.

## Developer mode

**Developer mode** on the title screen puts a DEV button by your purse (set it to any amount, jump floors, seat the
High Roller) and adds Clear it and Lose it to every table, settled at once with the real settlement and prizes.
Inside the game it adds a DEV row to every shop (Free purchases, Restock, +10,000¢), to the Sports Book (New games,
with Prize Packing always on and open tickets refunded; End live games, so the TVs jump to the final whistle), and a
DEV bar to every bout (Win it, Lose it, Free moves: no limit on draws, rolls or bids). The DEV panel also searches the
Dodgy Corner again, taking back what it gave.

## Code

**Every change comes with its tests** (docs/TESTING.md): new checks for what is new, the obsolete ones deleted, the
ones it touches brought up to date, and never a check loosened to get a change through. Tests check rules, not rates;
they never depend on chance or the clock.

**One of everything.** Nothing is coded twice: `npm test` fails on duplicated code (`tests/dupes.mjs`). Before writing
a helper, an input, a drawing or a rule, look for the one that exists (`ui/form.js`, `ui/chippaint.js`, `ui/thing.js`,
`ui/finish.js`, `ui/sign.js`, `ui/core.js`, `util.js`) and use or extend it; content shown in two places is drawn by the same function in both.

| Path | What it holds |
| --- | --- |
| `js/data.js` | All content: Rollers, tricks, dice, chips, tilts, floors, drinks, sports, jackets, cards |
| `js/content/` | Editable tables: dice materials, the Dice Shop, casts and dyes (`dice.js`); hover guidance (`guidance.js`) |
| `js/text/en.js` | Every line of game text, by key. `js/text.js` looks lines up (`t('floor.dice.sub', { n })`) |
| `js/bout.js` | The bout engine. Pure logic, no DOM. `resolve()` yields a step after every visible change |
| `js/ai.js` | The automated Roller, planning through the same API the player uses |
| `js/run.js` | Everything between bouts: floors, shops, wagers, settlement, the Ascent, saving |
| `js/ui/` | Screens. `core.js` has the transition helpers every screen uses; `dev.js` is developer mode; `gearmaker.js` the wallet and jacket maker |
| `js/content/finishes.js` | Finishes (the dice materials, cloths and hides) and how wallets and jackets look |
| `tests/` | Headless simulations: whole runs, balance by floor, Ascent bouts, the phased turn and Debt forecasts |
| `js/sport/packing.js` | Prize Packing, the Sports Book's wrestling: the rules, the match a bet scripts, and its broadcast as timed beats. Pure logic |
| `js/sport/packleague.js` | Prize Packing's league: seasons of tournaments, each a round robin then an eight-packer double-elimination ladder per weight class. Pure logic; `run.js` keeps the results and wrestles each stage |
| `js/ui/tv.js`, `js/ui/pix.js`, `js/ui/channels/` | The Sports Book TV (glass, CRT shader, glow), its four-colour pixels and figures, and what each sport shows on it. `channels/soon.js` makes the costly part of a show (the games it plays out) a game at a time between frames; `js/played.js` keeps each game played once a run (play a new one through `once()`/`costly()` with its `simKey`); `js/sport/work.js` + `worker.js` play those games on other cores (tag a new one's `once()` with its job); `channels/adreel.js` keeps the commercials as frames, shipped in `assets/tv/reels.bin` (`npm run reels` after changing a commercial) |
| `docs/DESIGN.md` | How the design workbook was turned into rules, and what is not built yet |
| `docs/TESTING.md` | Every change comes with its tests: the rule (TS-1 … TS-10), where the checks and the reports live |
| `docs/SPORTS-TV.md` | The Sports Book TVs and Prize Packing: the requirements by stage, and how each is checked |
| `docs/COMMERCIALS.md` | The House's brands (the shops' neon signs) and the commercials on the Sports Book TVs |
| `docs/HIGHLIGHTS.md` | Highlights for every sport: the key moments, the replays, the story, the legacy reel and the Paradise Sports post-game show |
| `docs/COUPONS.md` | Coupons in the wallet's ticket fold, memberships carrying shop discounts, and the Dice Shop's shelf on every floor |
| `docs/OPEN-QUESTIONS.md` | What is still needed from the designer to build the remaining systems |
| `docs/ROUND-19.md` | The latest list of notes, with what was done for each |
| `assets/` | The neon sign, split into its pink, cyan and dice tubes so each can flicker on its own |

```sh
npm start          # then open /tv.html: the TV lab, to step through a Prize Packing broadcast
npm test           # every test, several at once: the rules on the tables as written, then whole runs on the shipped content
npm test -- chips  # only the files named
npm run predeploy  # npm test, and the commercials' frames current: before publishing
npm run report:globall   # a sport's balance report (tools/reports/): rates printed, not checked
npm run balance    # win rates and bout length by floor
```
