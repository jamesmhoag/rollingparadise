# Grid Iron — proposed changes for review (18 December)

Drawn from the half-season anatomy (Stage 83, 96 games; `docs/reports/grid-anatomy-half-season.md`) and the
discussion after it. **Nothing here is built.** Each item has an ID for review: the change, why (the data), what is
there today, and anything left to decide. Once agreed, they go into `docs/GRIDIRON.md` as stages and are built in the
order at the end.

The principle throughout, the owner's: **remove the bugs, don't steer the game to a look.** Each team runs the same
process with what it has; patterns (rotation, specialists, matching personnel) should come out of that, not be written in.

---

## A. Players: one generator, one talent spectrum

**PR-1 One generator for every player.** Starters, backups, practice squad, draft classes and free agents are all made
by the same function. Only two inputs differ: his talent tier and his age.
- *Why*: today four pieces of code make players. Starters: the position's template ±0.10. The bench: the same, scaled
  down to 0.84–0.94 (the "lesser copy" of the starter). Practice squad: scaled to 0.76–0.86. Rookies: template ±0.12
  times a level, on another random stream. A draft built differently from the league moves the league over the seasons.

**PR-2 Uneven profiles.** A player is not his position's template plus noise. He has one or two real strengths and
real holes, and his traits and skills don't all move together. Examples of what should come out: a fast, strong
receiver with poor hands; a back who is good with the ball in his hands but runs routes poorly; a power back next to
a quick one; a press corner and a cover corner.
- *Why*: on every team the backups are better at nothing than the starter. Bench men better than the starter at their
  position, in its own skill: 29 of 624. No team has a back who is the better receiver, blocker or power runner than
  its starter.

**PR-3 A talent spectrum held steady.** Tiers: star, starter, role player, depth, practice squad. The league is seeded
with a set ratio of tiers, and every draft class is made to the same ratio, so each year's retirements are replaced
at the level they leave. The league should not drift worse, better or more average.
- *To decide*: the ratio. Proposed: measure the current league's spread first and set the ratio from it, so the
  starting point doesn't move.

**PR-4 No special-teams-only positions.** Every player has an offensive or defensive position on the depth chart.
Returners, gunners, cover men and return blockers come from profiles (a returner needs ball-carrying, not route
running; a gunner needs speed and strength, not hands). Those men play their position too, when injuries or a big
personnel group (five wide) call for them.

---

## B. Using the roster: one process every team runs

**PU-1 Each play picks its men by fit.** Each spot in a play already says what it needs: its job uses particular
skills (carrying, catching and running, blocking, covering, rushing). For each play and situation, a team puts in
the available man (healthy, not spent) who best fits that spot's needs. This one choice, made every play, is where
rotation, specialists and personnel matching come from. An ace who fits best almost everywhere plays almost every
snap. Two different backs each fit different plays and split the work. A weak spot is called around or lived with.
- *Why*: a team's top back has 91% of its carries in a game. Bench backs get 51 carries in 96 games. The defensive
  line never rotates (bench linemen play 0.3–2.6 snaps a team-game).
- *Today*: players come on only for a personnel group's positions or an injury (GT-9: the depth chart is the first
  healthy man at each position).

**PU-2 The call leans to the players.** Among the plays that fit the situation, a team leans toward the ones its own
players fit well. The same rule for every team, applied to what it has.

**PU-3 Tiredness is the reason to come off, not a number that decides plays.** Hard running and hits drain a man more
than a quiet snap does. Two long drives without rest leave a back spent, and the team uses PU-1 to put someone else
in. Tiredness should mainly cause substitutions. Its direct effect on outcomes stays small. An offensive lineman
playing every snap is normal football, and he shouldn't wear down into a liability.
- *Why*: tiredness today shrinks all a man's numbers evenly (0.25 × lost wind). That barely changes what he picks or
  how the roll goes: a back's carries from wind 0.90+ to 0.60–0.69 go 5.7 → 5.0 yards; under 0.60, 3.2. So it
  doesn't move outcomes, and nothing uses it to substitute either.
- *Today*: wind falls a little every snap and a little more for both men in a hit; nothing counts hard running or
  drive length.

**PU-4 Defence the same way.** The same fit rule picks defenders. Expected to come out of it: the line rotates (tired
legs matter most there), safeties, the middle backer and the top corner play most snaps, a star edge may stay on,
and the nickel corner comes on against three-receiver sets.

**PU-5 Balance read-out.** For every man picked because he fits a play, compare his results in those plays with the
man he replaced. A specialist who doesn't out-produce the starter in his own plays shows a player-balance problem,
not a usage one. A report, not a rule.

---

## C. Injuries, injured reserve, free agency

**PI-1 Injuries at the stated rate.** GR-20 says one or two a game, of real kinds and lengths.
- *Why*: measured 0.54 a game (24 games: 13). 12 of the 13 were out for a few plays. 10 were to the head, none a
  concussion. One man (a knee) was out for weeks.

**PI-2 Injuries carry between games.** A man out for weeks misses those weeks. The league keeps each team's injured
list through the season, and the off-season reads it.
- *Today*: an injury for weeks is recorded with the game, then forgotten. The next game has him back. (An open item
  since an earlier stage.)

**PI-3 Injured reserve.** A man out for a set number of weeks goes on injured reserve. He leaves the active roster,
opening his spot, his contract stays in force, and he comes back when the weeks are done. A shorter injury doesn't
use it: the next man up plays.
- *To decide*: how long out before injured reserve, rather than waiting him out.

**PI-4 Free agents through the season.** The men the off-season left unsigned stay a pool during the season. A spot
opened by injured reserve is filled from it with the free agent who best fits what the team lost (the PU-1 test).
- *Today*: the free-agent pool exists only in the off-season.

---

## D. The draft and the off-season

**PD-1 Draft classes to the same tiers.** Seven rounds. The star and starter tier is concentrated in the first 30 or
so picks. Rounds two to four hold future starters and role players. Later rounds hold depth and practice-squad men,
taken for need. Many of the class go undrafted and join the free-agent pool. Built by PR-1 to PR-3's ratio.
- *Today*: the draft has rounds (worst record first, each team for its biggest gap on one overall number), and its
  men are made by a separate generator.

**PD-2 Pick trades.** Teams can trade picks: up for a player they need, down for more depth or for a pick next year.

**PD-3 Teams judge prospects by what they can see.** A feeder league ("college") gives every prospect tape (what he
produced in games), and testing gives measurables (speed, strength, agility). Teams value him from tape and testing
only. His true numbers stay hidden, so gems slide in the draft and a first-rounder can have a bad trait that keeps
him below his draft slot.
- *To decide*: whether the feeder league plays real games in our engine (slow, real tape) or gives stat lines from
  the hidden numbers (fast, abstract). Whether the player of the game sees a prospect's true numbers or only the tape
  and testing.

**PD-4 Earn the job in practice.** A man's place on the depth chart comes from how he did in camp, the preseason and
the week's practice: the actual rolls, his numbers playing out, never his draft slot or his true numbers. A starter
who keeps losing his matchups loses snaps.
- *Today*: the depth chart is "who is best" by a formula on each man's true numbers (GT-9). Staff see the truth, so
  there's no bust and no gem. With PU-1, the fit test uses what the staff has seen, not the truth.

**PD-5 Turnover stays modest.** Measured today: 84% of starters are still starting for the same team after one
off-season, 61% after three; 20 rookies start somewhere in season two. The new draft and free agency should keep a
year's change about this size: "a little, not a whole new team."

---

## E. The play: calls, the passer and the rush

**PC-1 Throws behind the line go with the outside runs.** The bubble, now screen, swing and flat thrown at or behind
the line are an extension of the run game on the perimeter, called like an outside run (its personnel, its looks,
read off the box count and leverage). Held there until the rest of this list is settled.
- *Done*: a backward pass counts as a run (GS-13, Stage 84). 3 of 1,462 throws were backward; the screens are thrown
  forward, from 5–7 yards deep to about 3.5 behind the line.

**PC-2 Concepts keep their own drops.** One-step is for PC-1's throws only. Real concepts keep their timing: the
quick game three-step (slant/flat, stick, hitch), intermediate five-step (mesh, shallow, levels, curl-flat, flood),
deep seven-step and play action (four verticals, post-wheel, deep cross), with the plant and read at the top of the
drop.
- *Why*: one-step 35.4% and three-step 42.4% of dropbacks; mesh alone 26.8%, thrown on a one-step at 1.2 air yards.
  The engine's own table gives mesh four steps with reads at 2.1 and 2.7 s, but the book's design gives it one. The
  one-step share follows the offence's personnel: 44–70% of dropbacks in 10, 01, 00 and 02 personnel.
- *Today*: the drop comes from each design in the book (made at camp), not from the concept.

**PC-3 Bootlegs, play action and other variations come from the existing calling, not a new mechanism.** The play
caller keeps picking from the subset of plays that fit what he expects to see. No rule pushes bootlegs, play action or
deeper drops. If those plays are in the subset and pay, they get picked.
- *Why*: seven-step play action gives 12.8 yards a dropback (15.2 air yards) against 5.3 on a one-step, but it is 1.7% of
  dropbacks, and play action 3.5% in all (108 plays: the direction holds, the size is uncertain).
- *What changes*: nothing in the calling. PC-2 fixes the drops; then measure whether the calling picks these plays more
  on its own. If not, the cause is in what the plays' designs or results say, and that is looked at, not the calling.

**PC-4 The passer's reads.** Today a design's reads are cut to two (`griddesigns.js`, `.slice(0, 2)`), then the
check-down. Air yards don't grow however long he holds it (median 1.5–2.7 in every time band), and a quarter of
throws pass up a man 5+ yards deeper, more open and 3+ yards from anyone (43% of throws to backs).
- *To decide*: lift the cap to the concept's own progression (three or more reads), and make the check-down the last
  read, not a choice beside them.

**PC-5 Rush wins land somewhere.** A rusher's win gets him somewhere, by its kind, and the next man in his way is a
new matchup. Power drives the blocker back into the pocket (already so: the contact moves a step toward the passer).
Speed carries him around the edge on the arc, past the passer's depth. Agility puts him past his man at a particular
spot and facing: a swim over the top facing the passer, a spin turned and moving across. Technique gets him off the
block, free but no nearer. Whoever is in his way next (the guard sliding, the back in protection) is a new matchup.
- *Why*: a rusher wins one roll on 92% of dropbacks, the first at 1.2 s; the passer throws at 1.8 s (three-step) and
  is sacked on 3% of dropbacks; 1,063 reached the passer and 192 were sacks. PFF's NFL average time to throw was
  2.79 s in 2023.
- *Measure first*: how far the pocket is pushed by the throw, and how deep the rusher is at that moment.

---

## F. The matchup solver — a measured effect, no change

**PM-1 Recorded, not proposed.** This is how the solver is meant to work (MX-1). Both men roll a pick by their
numbers. The same pick is the attacker's win, the opposite is the counter, and anything else is an escape. Nothing
is missing and no change is proposed. It is here only as a measured effect, for the matchup discussion the owner
set aside for later.
- *Measured*: like men pick alike, so they match more often than even picks would, and the attacker wins more than the
  table's 25% while the counter falls below it. Passrush: 37% attacker, 16% counter. Run block: 42% and 6%. Climb:
  36% and 7%. Tackles: 31–35% and 4–8%.

## Order of building, once agreed

1. **A — players** (PR-1 to PR-4): everything else uses them.
2. **B — usage** (PU-1 to PU-5), with the balance read-out.
3. **C — injuries, injured reserve, free agency** (PI-1 to PI-4).
4. **D — draft and off-season** (PD-1 to PD-5). PD-4 (earned in practice) goes with B if the fit test is to use what
   the staff has seen from the start.
5. **E — the play** (PC-1 to PC-5): measure the pocket first; PC-2 before PC-3.
6. **F**: nothing to build; the matchup discussion comes later.

After each, the half-season anatomy (`DUMP=… node tools/grid-season.mjs 8` and `node tools/grid-anatomy.mjs`) is run
again and compared with Stage 83.

## Decisions wanted

1. PR-3: set the tier ratio from the current league's spread? (proposed yes)
2. PI-3: how many weeks out before injured reserve?
3. PD-3: feeder league by real games or by stat lines; does the player see prospects' true numbers?
4. PD-4 with B or after D?
5. PC-3: agreed, no new calling mechanism; fix PC-2 and measure.
6. PC-4: lift the two-read cap to each concept's own progression?
