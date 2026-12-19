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
| The data | A separate public repo, `rollingparadise-league`, with each season's days as files, published with GitHub Pages | Keeps the game repo's history small. Pages is free (1 GB site, 100 GB a month soft limit). The browser reads it as plain files. |
| The agents | The Claude GitHub App and Claude Code GitHub Actions: `@claude` in issues and pull requests, and a scheduled agent that checks each league run and opens a fix when it fails | Built for this, and can run on your Claude subscription (`CLAUDE_CODE_OAUTH_TOKEN`) instead of API billing |

Limits to know:
- GitHub turns off a public repo's schedule after 60 days without activity. The league's own commits to the data repo
  keep that repo active.
- Scheduled runs can start late.

## What only you can do on GitHub

These steps aren't reachable from this session:
1. Create the public repo `rollingparadise-league`, empty.
2. In its Settings → Pages, set Source to **GitHub Actions**.
3. Install the [Claude GitHub App](https://github.com/apps/claude) on both repos.
4. Add a repository secret `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`) to both repos.
5. Add a fine-grained token that can push to the data repo, as the secret `LEAGUE_PUSH_TOKEN` in the game repo.

## Build order

1. **The runner, headless.** It plays Grid Iron league days from a state file (rosters, injuries, staffs and what they
   have seen, film, the calendar) to a day's files, then puts the state back. It is checked by playing a week twice and
   getting the same files. This step needs nothing from GitHub.
2. **Seed** the past seasons and the window, then publish to the data repo.
3. **The workflow**: slide the window, publish, and the agent that watches it.
4. **The browser reads the server** for Grid Iron, and the local sim stays as the fallback when the server can't be
   reached.
5. **Each other sport**, as its adaptation is finished.
