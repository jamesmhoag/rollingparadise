# Grid Iron — the off-season as a market (proposal, for review)

19 December. Status: **agreed and built (Stage 88; OS-13 … OS-16 Stage 89; OS-1r … OS-3r and OS-17 Stage 90, docs/GRIDIRON.md)**, with the owner's addition to OS-6 (the draft
class leans toward what the league wants). The A/B (OS-12) is the next step. Requirements OS-1 … OS-12; the questions at
the end are answered there with the defaults taken.

The idea, in the owner's words: each season, teams look at how the winners won, especially in their own division and
conference. They then aim their draft and free-agent priorities at players with high PAST (power, agility, speed,
technique) and production in those areas. Teams will chase the same players. That makes those players scarce, so men
at the positions less in demand go later and give more value there. The hope is that the turnover between seasons lets
a team's story change, and lets the league's numbers move, through a process every team runs rather than a push
toward a look.

## 1. Study first: what the five seeded seasons show

Source: the league server's seasons 0–4 (`rollingparadise-gridiron-league`, `seasons/<n>/results.json`, the save in
`state/`). The 3→4 off-season was rebuilt exactly from the save; replaying it gives the same 53s, man for man. The save
keeps rosters for only the last two seasons. Off-seasons 0→1 to 2→3 can't be rebuilt exactly, because the IR
signings made during those seasons aren't kept, so a replay drifts away from what was played (67% of season 3's men).
Their stats are exact.

### 1a. The league as a whole barely moves (per team, per game)

| | S0 | S1 | S2 | S3 | S4 |
|-|-|-|-|-|-|
| points | 24.6 | 25.9 | 24.4 | 26.0 | 26.9 |
| passing yards | 206 | 216 | 201 | 204 | 216 |
| rushing yards | 151 | 149 | 152 | 163 | 162 |
| run share % | 57.5 | 56.5 | 58.5 | 58.7 | 57.0 |
| completion % | 74.0 | 73.4 | 75.0 | 74.1 | 74.2 |
| yards an attempt | 8.79 | 8.92 | 8.77 | 8.94 | 9.07 |
| yards a carry | 4.73 | 4.71 | 4.72 | 4.98 | 5.09 |
| interceptions | 0.51 | 0.45 | 0.39 | 0.38 | 0.45 |
| sacks | 1.40 | 1.34 | 1.32 | 1.24 | 1.35 |

There is one drift: the run game, from 4.7 to 5.1 yards a carry and from 151 to 162 yards. The starters' ratings
(the game's `valueOf`, averaged by position) moved the same way. From season 0 (as written) to season 3:
- the line: up from 0.573 to 0.592
- defensive tackles: down from 0.570 to 0.552
- free safeties: down from 0.680 to 0.656
- strong safeties: down from 0.674 to 0.645
- quarterbacks: up from 0.785 to 0.800

This is a lead, not a proven cause. The off-season's ageing and keep/draft rules may favour some positions over
others. Section 4 should log it every year so it can be checked rather than guessed.

### 1b. Each team's own numbers hardly carry over from year to year

How strongly a team's stat this season matches its own last season (24 teams; 1 = the same team again, 0 = no link):

| | 0→1 | 1→2 | 2→3 | 3→4 |
|-|-|-|-|-|
| win % | +0.25 | −0.16 | +0.12 | +0.01 |
| run share | +0.37 | +0.16 | −0.01 | +0.06 |
| passing yards | +0.30 | +0.43 | −0.25 | +0.34 |
| points | −0.08 | +0.36 | +0.30 | +0.05 |
| points allowed | +0.22 | +0.08 | +0.13 | −0.29 |
| sacks | +0.14 | −0.02 | −0.01 | +0.33 |

Teams don't have stable identities now. A team's record and style is close to a fresh draw each year:
- Paradise Bears: 3-10, then 10-4.
- Bramble Bulls: 8-6, then 0-14.
- Morning Peaks: 5-9, then 12-2.

The steadiness the owner noticed is in the league's averages, not in the teams.

The rosters explain much of it. The starters' average rating spreads very little between teams: a standard deviation
of 0.008 on a 0.66 mean. The best team is 0.676 and the worst 0.645. With teams that close on paper, 14 games of luck
decide the table. Season 3's ratings didn't match season 3's records (−0.02), though season 4's did (+0.53). **A
market can only change stories if talent can gather on some teams and thin out on others.** Today the off-season
evens it out.

### 1c. How the winners won

How strongly each stat went with winning, across the 24 teams:

| | S0 | S1 | S2 | S3 | S4 |
|-|-|-|-|-|-|
| points allowed | −0.75 | −0.45 | −0.59 | −0.56 | −0.75 |
| points | +0.50 | +0.65 | +0.37 | +0.74 | +0.62 |
| yards an attempt | +0.35 | +0.29 | +0.38 | +0.50 | +0.42 |
| yards a carry | +0.46 | +0.43 | +0.11 | +0.30 | +0.22 |
| sacks (defence) | +0.22 | +0.44 | +0.10 | +0.33 | +0.61 |
| pressures (defence) | +0.19 | +0.20 | +0.10 | +0.24 | +0.58 |
| run share | +0.07 | −0.04 | +0.15 | +0.20 | −0.21 |

Defence and passing efficiency went with winning every year. Running more didn't. Season 4 was the pass-rush year.

Division winners and the three things that set each one apart (in standard deviations from the league):
- S0, Glacier Ravens 11-3: points allowed +2.2, yards an attempt +1.7.
- S1, Marina Crocodiles 9-5: sacks +2.7, pressures +2.5.
- S2, Mesa Scorpions 11-3: points +2.7, passing yards +1.9.
- S3, Paddy Falcons 9-5: sacks +2.8, pressures +2.5.
- S4, Morning Peaks 12-2: tackles for loss +2.5, points allowed +2.3, rushing yards +1.8.

The full list is in the study output. Winners win in different ways from year to year, which is the variety a market
would read.

### 1d. The off-season as it is (gridyear.js, Stage 33) and what it did, 3→4

- **Ageing:** everyone gets a year older, the body grows to its prime and fades after it, and technique keeps growing.
- **Retirement:** men retire by age, by 16 years in the league, or when slowed.
- **Contracts:** a man whose contract runs out is re-signed if he's still among his team's best at his position for
  its fixed number of places. Otherwise he becomes a free agent.
- **The draft:** seven rounds, the worst record first. Each team picks for its biggest gap. A gap means fewer men at a
  position than the fixed quota (QUOTA), plus a little for old men there. A team with no gap trades down.
- **Free agency:** each gap is filled from the pool, the best first. It's a fill rather than a market. The surplus
  over the quota is released.
- **There is no 90-man camp, no cutdown, no trades of players, and no free agent deciding to retire.**

Measured for 3→4:
- Of the 1,290 men on the 53s, 87% stayed with their team. Only 3 moved to another team. Each team kept 44–49 of its
  53.
- 160 left the 53s. Their median age was 31.
- 172 joined:
  - 108 drafted (40 of them starting)
  - 34 free agents
  - 27 IR replacements
  - 3 from other teams
- 41 of the 576 starting places changed hands.
- The average man on a 53 has 5.8 years in the league (median 6). The owner's target is 2–3 seasons, especially at
  the bottom of the roster.
- The draft by position follows the quota: OL 17, WR 16, CB 11, and so on. Nobody's priorities show in it.
- No pick trades happened, because every team always had a gap.

## 2. Requirements

**OS-1 The off-season reads the season.** After the season, each team's staff compares itself with the winners. The
first comparison is its division winner; the second is the conference's winners, weighted less. It looks at a fixed
set of team measures (section 1c's, and those of the defence played against):
- points and points allowed
- yards an attempt and a carry, for and against
- sacks and pressures, for and against
- takeaways and giveaways
- third downs

Each measure is weighted by how strongly it went with winning in that division and conference that season. From the
team's gaps on the measures that mattered, it names its **wants**: the things to do better. A measure the team led on
and still lost with gets less weight. That is the "away from losing ways" half. Every team runs the same process, and
nothing names a style to aim for.

**OS-2 Wants become men.** Each want maps to the places and skills that make it. The mapping uses the needs the staffs
already keep (Stage 86: `placeNeed`, `vsRun` and `vsPass`, `carry:<type>`, `route:<route>`, `pass:<job>`). For
example:
- pressure → the rushers' `vsPass` rushing
- run defence → the box's `vsRun`
- yards a carry → the line's `run:` blocking and the backs' `carry:` work

A want raises the value the team's board gives a man in that need. The value is judged as the staff sees him:
- his PAST in that skill (the four numbers that make a skill)
- his production last season, where he has one

As today (PD-3), staff never see his real ratings. They see tape and tests for a young man, and what their staff saw
(the seen store) or his season's line for a veteran.

**OS-3 Value first, then the chase bonus.** A board ranks a man on his own value at the place he'd play, judged on
his own merits. The want adds a bonus weight to that man. It does not make the team take every man at the wanted
position. So a team that wants pass rush still takes a much better corner when one is there, and the second and third
rushers on its board don't jump the line. Because many teams share a want, the wanted men go early, and those at
positions few teams want slide. Nothing has to write that rule.

**OS-4 Balance, not quotas.** No position on the roster has a fixed count. Two rules keep a roster playable:
- **Cover every place.** A roster must hold enough men who can play each place on the field, the formations' places
  included. The man who would play is ranked by fit (Stage 86 `fitOf`), so a team that loses its quarterbacks still
  has one.
- **Each extra man is worth less.** The next man at a place adds less the more the team already has there. That keeps
  a team from loading six defensive ends.

These replace QUOTA in the draft, in signings and at the cutdown.

**OS-5 The 90-man off-season.** A team carries up to 90 men from the draft until the cutdown. Camp and the preseason
(the existing `camp` and `preseason`) play with the 90, so the staffs see the new men before they decide. That's the
seen store at work. At the cutdown each team keeps 53 and a practice squad by its board (OS-3) and balance (OS-4).
Everyone else is released.

**OS-6 Seven rounds, each team's own picks.** The draft stays seven rounds a team in the order of last season's
records (168 picks), from a larger class than today. Pick trades follow OS-8.

**OS-6a The class leans toward what pays (the owner, 19 December).** The league's wants, averaged over its teams and
carried through the places (OS-2), seed the draft class: more young men at the wanted positions, and those a little
better. It's a fudge, but young players tend to get good at the roles that pay. Tuning `draftLean` (the share) and
`draftLift` (the level).

**OS-7 Free agency is a pool that dries up.** These men become free agents:
- those whose contracts ran out and weren't re-signed
- those released at the cutdown or during the season
- undrafted men

Each free agent rolls to retire. The roll is weighted by his age and by how far down the pool he is: only the best
know they have a chance. Each position's pool is cut down to about ten men (tuning, starting at 10). Teams sign from
it in turns, by need and board (OS-3, OS-4), before the draft and again after the cutdown. The in-season IR signings
come from what's left, then the street as today.

**OS-8 Trades and cuts.** A team may:
- trade a player or a pick when both sides value what they get above what they give, each by its own board, wants
  included
- release a man under contract to make room

The number of trades in an off-season is a tuning number. This is the flexibility that lets a team change shape faster
than the draft allows.

**OS-9 Contracts set the turnover.** Contract lengths, who's re-signed, retirement and the free-agent pool's cap
(OS-7) are tuned so that the average career is about 2–3 seasons, shortest at the bottom of the roster. That number
is measured (OS-11), not forced.

**OS-10 Style stays as it is (to confirm, Q1).** A team's way of playing (run, aggression, blitz) is unchanged. Only
its roster shifts. Its staff already chooses plays from what it has (the fills, the reads, the call sheet). This
follows the owner's "toward winning ones via personnel upgrades".

**OS-11 Every off-season is written down.** The runner writes `seasons/<n>/offseason.json`:
- each team's reading: the measures, the weights and its wants
- its board's top 20
- every pick, signing, trade, cut and retirement, with the reason
- the 53s and the practice squads, with stable player IDs (also needed for career stats)
- the team lines of each game, including what each defence gave up (today's results only give each man's season)

This is the study the owner asked for. The trends and the priorities can then be read each year, not reconstructed.

**OS-12 Judged by an A/B run, not by a target.** On the server, ten seasons are played twice from the same start:
once with today's off-season and once with this one. They're compared on:
- how much the league's averages move from season to season
- how much a team's stats and record carry from one year to the next (1b)
- the spread of starters' ratings between teams (1b)
- whether wanted positions go earlier in the draft (OS-3)
- career length (OS-9)
- signs of a runaway: a 0-14 or 14-0 season, one style taking over, one position's prices running away

Nothing is tuned to hit a number. The comparison decides whether the market stays.

## 3. Cost

- **Camp with 90 men:** camp and the preseason play more snaps, so the season's run time goes up. It will be measured.
  The seasons already take about 38 minutes on the server.
- **The free-agency turns and the trade checks:** small next to the games.
- **The save:** rosters of 90 in the off-season. The pins are already compact.
- **The browser:** off-seasons happen only on the server (see LEAGUE-SERVER.md). The browser reads the results.

## 2b. After the A/B: front offices, the cap, plans, the class's range (the owner, 19 December; built, Stage 89)

The A/B (docs/reports/grid-offseason-ab.md) found the market made turnover but not stories. Teams were even and got
more even, and the league's starters inflated. The owner's answers:

**OS-13 Front offices roll.** Each team has a front office with PAST in three skills, as a man has:
- scouting
- planning
- dealing

The numbers are drawn for the team and move a little each season (`orgDrift`). The point isn't lasting bad teams.
Its off-season decisions are rolls through the same matchup resolver as a man's on the field (the gridmatch tables
`scout`, `plan`, `deal`, `terms`):
- **Reading a man:** its scouting against how hard he is to read. A rookie is hardest, another team's man next, its
  own easiest. Won, the board sees him close to what he is. Escaped, about as its film has it. Countered, a misread
  either way.
- **A trade:** its dealing against the other office's. Won, the deal closes even if it costs the other a little.
  Escaped, it closes only if both gain. Countered, no deal.
- **A contract:** its dealing against the man's asking. Won, he signs under his ask; escaped, at it; countered, over
  it.

**OS-14 A salary cap.** Every man has a pay and contract years.
- **The asking.** A man asks by his share of the league's men at his place, to a curve. It runs up to what the place
  is worth to winning: its weight through the measures (OS-2), divided by its men on the field, with the kickers
  least. A place the league wants pays more (`payLean`).
- **Rookies** are paid on a scale by pick. The undrafted and the free agents left get the least, and practice squads
  half of it.
- **The cap** defaults to the average team's asking. Re-signings and signings must fit under it, and the cutdown
  keeps a man only if his pay fits with the least for every place still to fill.
- **What a winner faces:** it can't keep everyone, and a man let go under contract is a release.

**OS-15 Plans that take time.** Every team re-reads the season (OS-1), but a team's wants are now a plan it keeps
from year to year. Its planning rolls against how far the league has turned from that plan:
- won: it takes the new read
- escaped: it goes halfway
- countered: it keeps last year's plan

A team that lost last season tries harder: its office brings more to every off-season roll (`tryHarder`, up to
twice it at no wins).

**OS-16 The class in the league's range.** No young man comes in above the best, or below the worst, of the league as
written at his place, and the lean's lift stays inside that range. The talent coming in is Stage 33's class: 10 a team
in the league's spread. The rest of the class are camp bodies below a practice squad's level, so the larger class adds
bodies to camp, not talent to the league.

*21 December: OS-1r's stat sets are replaced by EPA (docs/GRIDIRON-WATCHING-NOTES.md, WN-7): a place's importance is
what its men's plays were worth, read across the league over two seasons. The stats below are kept, in the box
score and the leaders. Later that day WPA (win probability added) joined EPA: each place's importance, each team's
gaps and each man's production are the average of the two readings (WN-7b).*

## 2c. Importance from the players' own lines (the owner, 19 December; built, Stage 90)

The owner rejected the table of positions behind each team measure (OS-2's map). Under it, the line, quarterback and
corners led the league's lean every season because of how many measures they sat behind, not because of what happened.
Importance has to come out of what the players do. These replace OS-1's measures and OS-2's map.

**OS-1r A role's own stats, each counted once.** Each kind of play is credited to the man who did it, and isn't used
again another way. The passer's air yards are his; the yards after the catch are the catcher's. Pass defence is the
cover's targets against and the routes he took away, not again yards a pass. Ratios are used where they tell more than
totals.

| Role | Stats |
|-|-|
| Quarterback | completion %; air yards an attempt; touchdowns to interceptions; placement (the throws he placed against the man on the ball) |
| Backs | rushing yards; yards after the catch; broken tackles; yards after contact; touchdowns |
| Receivers and tight ends | receptions; yards after the catch; broken tackles; touchdowns |
| Offensive line | clean pocket (time to the first pressure); pressures allowed a pass block; sacks allowed (charged to the blocker the rusher beat); blocks won and lost (a share of his block steps); downhill (block steps at the second level); pancakes |
| Defensive line | sacks; pressures; QB hits; run stops (a run held to two yards); tackles for loss; forced fumbles; passes defensed |
| Linebackers | the line's, and the cover's: passer rating against when targeted; routes covered (read by the passer, taken away, thrown elsewhere); interceptions |
| Defensive backs | the cover's, and passes defensed; run stops; sacks; forced fumbles; missed tackles (against) |
| Kicker / punter | field goal %, field goals, extra points / net yards a punt |

The game records the new lines as counts only, so the play itself is untouched: air yards and yards after the catch,
placement, the pocket, pressures and sacks given up, block steps, pancakes, run stops, targets and the rest against
the cover, routes covered, punts' net.

**OS-2r A position's importance is what its men did beside their record.**
- **Production.** A team's production at a position is its men's lines together, each stat against the league's
  teams, averaged.
- **Importance.** How strongly that production went with winning in its conference that season (and across the
  league, for pay). A role with more to show has more ways to show it, so importance can bubble up for active roles,
  but nothing is counted twice.
- **The board.** A man's production on it is the same thing for him alone, against the league's men at his place.

**OS-3r Wants are a list in order.** At each position, a team's want is its gap to its winners times that position's
importance. Wants are ranked: the first counts in full, each after it less (`wantDecay`). A place a team led its
winners at and still lost with counts a little against.

**OS-17 Needs.** After retirements and expiring contracts, each team lists the places short of their usual number or
of what a roster must cover. Those are filled first (`needW`) and logged.

**Also:**
- the draft class leans by the teams' position wants directly
- pay ceilings follow the league's importance of each place (all alike before the first read)

## 4. As built (Stage 88)

- **Where:** `js/sport/gridyear.js` (the market: `campPhase`, `trade`, `cutPhase`, `readSeason`, `offseasonLog`);
  `js/sport/gridsave.js` (each game's team lines and men's lines, a season's totals of them, the pool, the camp
  roster, each man's id); `tools/league/gridiron.mjs` (camp with the 90, then the cutdown, then `offseason.json`);
  `tools/league/compare.mjs` (the A/B read-out); the data repo's `ab.yml` (the A/B run).
- **Today's off-season stays** behind tuning `market: 0`, for the A/B.
- **The browser has no camp of 90:** its cutdown goes by the board alone. On the server, camp is played with the 90
  (four strings deep), and what each staff saw there counts at the cutdown (`campW`).
- **A man is scored against his position's norm.** The game's rating (`valueOf`) runs higher for kickers and
  passers than for linemen, so without that the first build kept 2–3 kickers and 5–6 linemen. A 53 must cover the
  squad's places, a second passer, two backup linemen and a long snapper.
- **Production** is a man's season, from the lines now kept with each game: yards and touchdowns for the ball
  carriers and passers, and tackles, sacks, picks and pass breakups for the defence. Linemen have none.
- **What the build leaves out:** pick trades (OS-8 trades only players) and the defence's third-down line before the
  first season is kept. The seasons already on the server have no team lines, so their first off-season reads nothing.
- **Ten off-seasons with no games** (a check of the mechanics, not the A/B), Stage 33's against the market's:
  - men kept by their team a year on: 90% against 79%
  - a stint on the 53s that ended: median 6 seasons against 3
  - years in the league of a man on a 53: about 5.0 against 4.1
  - men at each place on a 53 vary by team under the market (linemen 6–10, defensive ends 2–5, quarterbacks 2–4),
    against fixed counts under Stage 33's

## 5. Questions for the owner (the defaults taken, 19 December: say if any should change)

1. **Style (OS-10):** only the roster shifts, and the team's run/aggression/blitz stays as written? Or should a team
   that rebuilt its line around running also lean its calls that way? *Taken: only the roster.*
2. **Money:** there's no salary cap. Without one, free agency is decided by turn order and need. Is that enough for
   now, or should a cap come with this? *Taken: no cap.*
3. **The roll to retire (OS-7):** about ten men a position left in the pool. Should that apply to every position the
   same (kickers and long snappers too)? *Taken: every position the same.*
4. **Reading the conference (OS-1):** how much less does the conference count than the division? I'd start at half.
   *Taken: half (`confW` 0.5).*
5. **The seasons already played:** do the A/B ten seasons start from the server's season 4? Or from a fresh season 0,
   so the first off-season isn't shaped by the old rules? *Taken: a fresh season 0 for both sides.*
