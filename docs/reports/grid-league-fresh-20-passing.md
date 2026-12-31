# Grid Iron: the passing game in the fresh league, play by play (30 December)

The owner asked whether the fresh league (docs/reports/grid-league-fresh-20.md) is still boom or bust:
- Is the passing an average of extremes, or a real range of plays?
- Is it harder to throw deep, and easier to throw short?
- Do the wide receivers get the looks?

**Sources:**
- Every snap of the 336 games that keep their playback (seasons 18 and 19, game `a9669ac`, even picks): 24,263
  throws, 2,332 sacks and 14,204 runs, counting downs 1–4 only (no tries, penalties or kicks).
- For the receivers, the season lines of all 20 seasons: 480 team-seasons.

The script is in the session scratchpad (`pass.mjs`); its output is copied here as it came.

NFL figures are a signal only and unverified (from memory, not looked up for this report).

## 1. Depth hardly matters past 5 yards

| Air yards | Share of throws | Caught | Broken up | Picked | Yards an attempt | YAC mean (median) | Success | Gained 20+ |
|-|-|-|-|-|-|-|-|-|
| behind the line | 17.6% | 80.2% | 3.0% | 1.1% | 3.0 | 3.7 (2.0) | 24.5% | 2.8% |
| 0–4 | 32.5% | 70.9% | 9.7% | 2.4% | 3.8 | 3.4 (2.6) | 36.9% | 0.7% |
| 5–9 | 11.3% | 55.4% | 25.9% | 4.6% | 6.6 | 4.2 (2.1) | 51.3% | 3.9% |
| 10–14 | 14.6% | 49.9% | 28.6% | 5.5% | 8.5 | 5.1 (2.0) | 47.8% | 8.3% |
| 15–19 | 7.4% | 51.9% | 26.2% | 5.5% | 14.0 | 9.5 (3.8) | 51.2% | 34.7% |
| 20–29 | 7.6% | 50.3% | 25.8% | 5.1% | 17.5 | 10.2 (3.9) | 50.2% | 50.3% |
| 30+ | 9.0% | 52.5% | 20.6% | 5.0% | 27.3 | 12.7 (6.6) | 52.3% | 52.3% |

Success means the play gained 40% of the yards to go on 1st down, 60% on 2nd, and all of them on 3rd and 4th.

**Short and long behave differently:**
- **Under 5 yards it is easy, and it goes nowhere.** Half of all throws (50%) are behind the line or under 5 yards.
  They are caught 71–80% of the time, but succeed only 25–37% of the time and gain 3–4 yards an attempt.
- **From 5 yards on, depth costs nothing.**
  - The catch rate stops falling at 5–9 yards (55%) and sits at 50–52% all the way past 30.
  - Broken up: about 26% at every depth from 5 to 29.
  - Picked: about 5% at every depth from 5 on.
  - So a 30-yard throw is as likely to be caught, and no likelier to be picked, than a 10-yard throw, and it gains three
    times the yards (27.3 an attempt against 8.5).
- **Yards after the catch grow with depth.** The deep means come from a few long runs: the medians stay at 2–7 yards.

**Against the signal (unverified):** in the NFL completions fall steadily with depth: about 75% at 0–9 yards, about 55%
at 10–19, about 35% at 20+, with deep throws picked more often. Here the fall stops at 5 yards.

**The result is a passing game that is boom or bust by depth.** Throws of 15+ air yards are 24% of throws, and they gain
50% or more of their yards to go about half the time. Most of the passing yards come from a few plays:
- **63% of all passing yards come from 20+ completions,** which are 13.4% of throws.
- For runs, 44% of rushing yards come from 20+ runs, which are 4.8% of carries.

## 2. The shape of a play: passes split, runs bunch

| | Lost | 0 | 1–4 | 5–9 | 10–19 | 20+ | Mean | Median |
|-|-|-|-|-|-|-|-|-|
| Drop-backs (throws and sacks) | 11.1% | 35.7% | 15.0% | 13.7% | 12.2% | 12.3% | 7.1 | 2.0 |
| Runs | 9.3% | 12.5% | 50.8% | 16.5% | 6.0% | 4.8% | 5.1 | 2.0 |

- **A drop-back is a coin toss.** 47% gain nothing or lose yards; the rest spread evenly from 1 yard to 20+. Its mean of
  7.1 sits over a median of 2.
- **A run bunches.** Half of all runs gain 1–4 yards, and its mean of 5.1 also sits over a median of 2.
- The success rates are close: 41% of throws, 38% of drop-backs counting sacks, and 37% of runs.

## 3. The game from week to week: a wide range

Each team-game averages 36.1 attempts and 309 passing yards:

| | 10th percentile | Median | 90th percentile |
|-|-|-|-|
| passing yards (sd 126) | 153 | 309 (the mean) | 479 |
| yards an attempt (sd 3.0) | 5.2 | 8.2 | 12.6 |

A team can throw for 150 one week and 480 the next. Section 1 suggests most of that range is how many deep balls landed
that day.

## 4. By down

| Down | Throws | Mean air | Caught | Yards an attempt | Success | Runs | Run success |
|-|-|-|-|-|-|-|-|
| 1 | 10,148 | 9.3 | 62.9% | 8.3 | 45.9% | 6,467 | 38.5% |
| 2 | 7,767 | 8.9 | 63.9% | 8.2 | 39.3% | 4,774 | 34.0% |
| 3 | 6,065 | 10.5 | 62.5% | 9.4 | 36.6% | 2,788 | 35.3% |
| 4 | 283 | 8.1 | 63.6% | 6.6 | 40.6% | 175 | 68.6% |

**On 3rd down:**

| Yards to go | Throws | Mean air | Thrown past the sticks | Converted by a throw | Runs | Converted by a run |
|-|-|-|-|-|-|-|
| 1–3 | 780 | 8.5 | 64.2% | 55.0% | 919 | 64.1% |
| 4–6 | 1,391 | 9.6 | 57.1% | 43.0% | 700 | 32.1% |
| 7–10 | 2,474 | 11.1 | 52.6% | 35.3% | 805 | 17.5% |
| 11+ | 1,420 | 11.4 | 32.3% | 22.5% | 364 | 7.7% |

- Passers throw deeper on 3rd down, and throw past the sticks less as the distance grows.
- On 3rd and long, 2 in 3 throws fall short of the sticks.
- Runs convert short yardage (64% at 1–3) and fall off quickly beyond that.
- The calls by situation look sensible. What a throw gains at each depth is what's flat.

## 5. The receivers: looks are spread thin, and rank doesn't show

All 20 seasons, each team's receivers ranked by their targets in the season:

| Receiver | Share of targets | Targets a season (14 games) | Caught | Yards a target | Yards a catch |
|-|-|-|-|-|-|
| WR1 | 18.7% | 93 | 58.8% | 11.0 | 18.6 |
| WR2 | 15.3% | 76 | 58.0% | 10.7 | 18.5 |
| WR3 | 12.8% | 64 | 58.8% | 10.6 | 18.0 |
| WR4 and down | 17.2% | 86 | 60.2% | 9.1 | 15.1 |
| TE1 | 12.9% | 64 | 61.9% | 7.2 | 11.7 |
| TE2 and down | 6.6% | 33 | 60.7% | 7.0 | 11.5 |
| RB1 | 12.1% | 60 | 78.8% | 4.0 | 5.1 |
| RB2 and down | 4.5% | 22 | 77.3% | 4.1 | 5.4 |

- **The wide receivers get the most looks: 64% of targets.** But they are shared out: the WR1 gets only 18.7%.
  - Teams' bench receivers (WR4 and down) together get almost as many targets as the WR1.
  - A team's most-targeted man had a median 19.1% of its targets (the range was 14–29%).
  - In the NFL a WR1 commonly gets 25–30% (unverified).
- **WR1, WR2 and WR3 catch the same share (58–59%) and gain the same yards a target (10.6–11.0).** The man a team throws
  to most is no surer and no more productive than its third man. That may mean the targets follow the play and the
  coverage, not the receiver. It may also mean the receivers' skill shows little in the catch and placement matchups.
  This report doesn't separate those; a read of catch rate against the receiver's own catching and running skill would.
- The season's leaders (S19) had 110–147 targets and 880–1,570 yards.

## What is consistent, and where the levers are

1. **The calls behave.** Teams throw deeper on 3rd down and run on 3rd and short, and success holds steady by down.
2. **The outcome of a throw is flat past 5 yards.** Catch rate, broken-up rate and pick rate don't change with depth,
   while yards do. This is the boom-or-bust, and it drives the rich passing game:
   - the high yards an attempt;
   - 63% of passing yards on 13% of throws;
   - the 150-to-480 swing from week to week.

   It's the same pattern the boom-bust report found on the old game (docs/reports/grid-boom-bust.md): deep caught as
   often as intermediate. Even picks didn't change it. **The lever is the throw's outcome tables and ranges by depth**
   (the placement, the catch point and the cover's reach in the air time; OT-1 … OT-8), not the calls.
3. **The short game is reliable and empty.** Half the throws are under 5 yards, caught 71–80% but succeeding 25–37%.
   Whether short completions should gain more (YAC) or be thrown less is a design call.
4. **Receivers are interchangeable in the results.** Looks spread across five or six men, and rank doesn't change the
   catch rate. Whether a top receiver should draw more targets (a read or call that looks for him) and do more with them
   (his skill in the matchups) are separate questions.
