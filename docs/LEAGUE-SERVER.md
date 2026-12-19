# The league server (plan, for review)

Grid Iron goes first. Each sport follows once its adaptation is finished. Nothing is built yet.

## What the server is

- **One shared league timeline, simmed ahead.** The server plays the league one league day at a time with the same
  engine as the game, and keeps each day's games. That means each game's playing (the "broadcast", what the sets draw)
  and what's derived from it (results, standings, box scores, stats, SportNet pages, highlights).
- **Every player reads the same league.** A run asks the server for its league day's games instead of simming them, so
  the browser plays nothing (SIM-A's one playing moves to the server). Every player sees the same results, records and
  pages.
- **A player keeps his own pace.** Each floor is the next league day in his own game, as now (SIM-I). Players sit at
  different days of the same timeline; the server only has to be ahead of all of them.

## The timeline

| Piece | Rule |
|---|---|
| History | Seeded with a few past seasons (3 proposed), played in full. Only what's derived from them is kept: results, standings, stats, pages, and highlight clips. |
| The window | The days that keep each game's full playing (the broadcast): the active season and the next. Grid Iron is about 0.53 MB gzipped a game and about 95 MB a season, so the window is about 200 MB. |
| Ahead | The server plays the next season in full before any player can reach it, so a player never waits on the server. |
| A new player | His first run starts at a day inside the active season (proposed: within its first weeks, so there's a season to watch). |
| Falling behind | A day that leaves the window keeps its results and pages but loses its broadcast. A player whose next day has left the window is moved forward to the window's first day, shown as "the league has moved on", and the days in between can be read on SportNet. |
| Moving on | When most of the window's first season is behind the furthest-ahead data, the window slides a season: a new season is played ahead and the oldest season's broadcasts are dropped. |

The Book needs no change while there's one player: results already exist before bets today, and are hidden until the
game airs. With several players, a result must not show on SportNet or in the highlights until the game has aired in
that player's own run. Each player's own day already gates that, so the shared data is safe as long as the browser
shows only days up to its own.

## Where it runs (free, and run by agents)

| Part | Choice | Why |
|---|---|---|
| The league runner | A GitHub Actions workflow running `node` with the game's own engine (`tools/league-*.mjs`) | Free and unlimited on a public repo. Agents already work in this repo. |
| The data | A separate public repo per sport, `rollingparadise-gridiron-league` first, with each season's days as files, published with GitHub Pages | Keeps the game repo's history small. Pages is free (1 GB site, 100 GB a month soft limit). The browser reads it as plain files. |
| The agents | The Claude GitHub App and Claude Code GitHub Actions: `@claude` in issues and pull requests, and a scheduled agent that checks each league run and opens a fix when it fails | Built for this, and can run on your Claude subscription (`CLAUDE_CODE_OAUTH_TOKEN`) instead of API billing |

Limits to know:
- GitHub turns off a public repo's schedule after 60 days without activity. The league's own commits to the data repo
  keep that repo active.
- Scheduled runs can start late.

## Set up (18 December)

- **The data repo** [jamesmhoag/rollingparadise-gridiron-league](https://github.com/jamesmhoag/rollingparadise-gridiron-league)
  is public, and Pages publishes its `main` at https://jamesmhoag.github.io/rollingparadise-gridiron-league/.
- **The league workflow lives in the data repo** (`.github/workflows/league.yml`). It checks out this game repo, which
  is public and needs no token, plays, and pushes to its own repo with its own token, so no push token is needed. The
  repo keeps one commit, the league as it stands, so seasons that leave the window don't stay in its history.
- **The watcher** (`league-watch.yml`, in the data repo) has Claude open an issue with the cause and the fix when a
  run fails.
- **`@claude`** in this repo's issues and pull requests (`.github/workflows/claude.yml`).

Still the owner's, because they need a secret or an app install:
1. Install the [Claude GitHub App](https://github.com/apps/claude) on both repos.
2. Add the secret `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token` on your computer) to both repos. Until then
   the watcher and `@claude` don't run; the league itself doesn't need them.

## Seeded (19 December)

The second seeding run took 1 h 54 min; the first, at 3 h 10 min, played everything but could not publish, because its
state was 107.85 MB as plain JSON, over GitHub's 100 MB a file. Fixed: the state is gzipped, and each pin keeps the
staffs' record compactly. A failed run now keeps its league as a 14-day artifact.

- **Published:** seasons 0–4, 168 games each, with season 3 live. Seasons 3 and 4 keep their broadcasts (93 and 94 MB);
  seasons 0–2 keep results only (356 KB each). The state is 15 MB gzipped, and the repo is 203 MB in all.
- **The seasons:**

| Season | Points a team a game | Best | Worst | Passing / rushing / receiving leaders |
|---|---|---|---|---|
| 0 | 24.6 | Glacier Ravens 11-3 | Pasture Bison 3-10-1 | Ace 4,309 · Coral 2,128 · Arrow 1,406 |
| 1 | 25.9 | Mesa Scorpions 10-4 | Paddy Falcons 4-10 | Duke 3,885 · Yaleham 2,028 · Darter 1,365 |
| 2 | 24.4 | Mesa Scorpions 11-3 | Frigid Pines Boars 3-11 | Duke 3,665 · Rumbo 2,016 · Kite 1,067 |
| 3 | 26.0 | Blossom Field Hornets 11-3 | Paradise Bears 3-10-1 | Honk 3,748 · Vicwin 1,740 · Monsoon 1,461 |
| 4 | 26.9 | Morning Peaks Gorillas 12-2 | Bramble Bulls 0-14 | Tusker 3,661 · Wadeden 2,211 · Turbo 1,203 |

- **To look into:**
  - Scoring rose from 24.6 to 26.9 points a team a game over the off-seasons. PR-3 says the league shouldn't drift.
  - Bramble Bulls went 0-14 in season 4.
  - The server's schedule is SL-12's divisional one, as `tools/grid-season.mjs` plays it, but the browser's
    calendar pairs Grid Iron teams at random each week (`gamesToday`, `pairs: 'week'`). Step 4 settles which one is
    the league's.

## Step 4: the browser reads the server (proposal, for review)

| ID | Proposal |
|---|---|
| LS-1 | **Where a player is on the timeline.** A new player's first Grid Iron day is a day of the live season (its first week, proposed). His Grid Iron season is the server's from then on; the offset is kept in his profile. Each floor moves him one league day, as now. |
| LS-2 | **A day's games come from the server.** For his day, the browser fetches `seasons/<n>/schedule.json` and the day's games (`games/<key>.json.gz`, unzipped with `DecompressionStream`). They replace `GI.script` everywhere a Grid Iron league game is played: the Book, the sets, the desk, the highlights, SportNet. The matchups come from the server's schedule. The game and the data are both on `jamesmhoag.github.io`, so no cross-origin setup is needed. |
| LS-3 | **The rest of the league from the server too.** Standings, every man's season line, rosters, the injured list and the off-season (the draft and the street) are the server's. The browser no longer keeps its own Grid Iron league save, only what it has shown (SIM-F), up to his day. |
| LS-4 | **No result before it airs.** The browser shows nothing beyond his own day: SportNet, the standings and the desk read the server's files only up to it. |
| LS-5 | **The Book needs no change.** Since `scriptBet` plays each seed straight, the House's line (BK-25) is already made from what it knows, not from the result. |
| LS-6 | **Moving on.** A day whose broadcasts have left the window moves him to the window's first day ("the league has moved on"). |
| LS-7 | **Fallback when the server can't be reached.** Proposed: no Grid Iron games that floor, and the sets show the studio. A local sim would split his league from everyone's, so it's offered only as a developer option. |

Open questions for the owner:
1. LS-7: no Grid Iron that floor, or a local game that diverges?
2. LS-1: does a new player start in the live season's first week, or anywhere in it?
3. The schedule: SL-12's divisional schedule (as the server plays it) or the browser's random weekly pairs?

## Build order

1. **The runner, headless** (built: `tools/league/gridiron.mjs`, `tools/league/window.mjs`). It plays Grid Iron league days from a state file (rosters, injuries, staffs and what they
   have seen, film, the calendar) to a day's files, then puts the state back. It is checked by playing a week twice and
   getting the same files. This step needs nothing from GitHub.
   Measured: a season's camp and preseason take about 7 minutes and each week of games about 2.5, so a full season is
   about 40 minutes. A game is about 0.54 MB gzipped. Two runs from the same state wrote identical files, and the
   off-season rolled into season 1 from the saved state.
2. **Seed** the past seasons and the window, then publish to the data repo (done, 19 December).
3. **The workflows** (built): the league and its watcher in the data repo, `@claude` here. A schedule comes after
   validation.
4. **The browser reads the server** for Grid Iron, and the local sim stays as the fallback when the server can't be
   reached.
5. **Each other sport**, as its adaptation is finished.
