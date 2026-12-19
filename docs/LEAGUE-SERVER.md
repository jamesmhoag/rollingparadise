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

## Build order

1. **The runner, headless** (built: `tools/league/gridiron.mjs`, `tools/league/window.mjs`). It plays Grid Iron league days from a state file (rosters, injuries, staffs and what they
   have seen, film, the calendar) to a day's files, then puts the state back. It is checked by playing a week twice and
   getting the same files. This step needs nothing from GitHub.
   Measured: a season's camp and preseason take about 7 minutes and each week of games about 2.5, so a full season is
   about 40 minutes. A game is about 0.54 MB gzipped. Two runs from the same state wrote identical files, and the
   off-season rolled into season 1 from the saved state.
2. **Seed** the past seasons and the window, then publish to the data repo.
3. **The workflows** (built): the league and its watcher in the data repo, `@claude` here. A schedule comes after
   validation.
4. **The browser reads the server** for Grid Iron, and the local sim stays as the fallback when the server can't be
   reached.
5. **Each other sport**, as its adaptation is finished.
