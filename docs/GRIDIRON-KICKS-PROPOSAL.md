# Grid Iron: the kicking game played by the engine (proposal for review, 24 December)

The owner's direction (24 December): field goals, punts and kickoffs go through the same engine as every other snap,
on the existing engine's rules and real football's rules and strategy, with no functionally different mechanism
anywhere. This follows the watching note WN-12: the lines on a kick looked faked because they are.

## What a kick is today, and what is different about it

The engine plays a snap with every man on the field: his job, his path, his PAST, and a matchup from its table whenever
he meets someone (MX-1 to MX-30). A kick plays almost none of that:

| Part of a kick | How it is decided now | What a snap would do |
| --- | --- | --- |
| The field goal's block | one roll, one rusher against the kicker (`blockKick`); nobody else plays | every rusher against his protection, then a hand in the ball's path |
| The field goal's make | the kicker against a prop scaled by the distance; a yes or no | where his kick goes, then whether that path goes between the posts |
| The punt's block | each edge rusher's one pass-rush roll, then a formula for his time to the block point | the same as the field goal's |
| The punt's distance and aim | a formula from his leg, plus the kick's matchup | the kick's matchup, then the ball's flight |
| How close the gunners get | a formula with two random numbers in it | the gunners against their jammers, then chasing the ball |
| The returner's read of where it lands | the landing spot plus a random error | his read against the kick (MX-5) |
| The punt's bounce and roll | a weighted random spin and random roll lengths | a loose ball |
| The return | the engine, but from where a formula puts everyone at the catch | the same play carried on from the snap |
| The kickoff's distance | a formula from his leg, plus the kick's matchup | the kick's matchup, then the ball's flight |
| The onside kick | one roll between two men | a loose ball and the two lines going for it |
| The picture | scripted scenes (`fgScene`, `kickScene`) until the catch | the engine's record, as for any play |

Each of these is either a mechanism of its own or a random number, against MX-22 (no odds) and MX-3 (nothing moves at
random). The proposal replaces all of them with the snap's own engine.

## The rules, from real football

These are the rules the formations and the play must keep. Sources at the end.

- **Who may go before the kick.** On a punt, only the end men on the line (the gunners) may go downfield before the
  ball is kicked. Everyone else blocks until it is away.
- **Protecting the snapper.** On any kick, a defender within a yard of the line must be wholly outside the snapper's
  shoulder pads at the snap. Nobody may push a team-mate into the formation, and since 2017 nobody may leap over the line
  to block a kick. (The `blockKick` table's *Leap* play would go: a hand at the kick then comes off the edge, through a
  gap, or by timing the snap.)
- **The operation.** A punt is about 2.0 s from the snap to the foot: the snap to his hands about 0.7 s, his get-off
  about 1.3 s, a few yards deeper when he is backed up. A field goal is about 1.3 s from the snap to the foot. A bad
  snap or a slow get-off is the time a block needs.
- **The punt formation.** The spread punt is the snapper, two guards and two tackles with tight splits, a wing behind
  each tackle, a personal protector (or a three-man shield) in front of the punter, the punter 13 to 15 yards back, and
  the gunners split wide. Protection is a zone the blockers set back into, with the snapper taking his gap and the
  protector picking up whoever comes free. After the kick, each man covers down his own lane, and the punter is the
  last man back.
- **The field goal formation.** A tight line with a wing outside each end, the holder 7 yards back, and the kicker a
  step and a half behind him at his angle. Protection is gap protection, with the wings closing off the edge.
- **After the kick.**
  - A kick blocked behind the line is a loose ball either side may recover and advance. On fourth down, the kicking
    side recovering it short of the line to gain loses the ball.
  - A punt touched beyond the line by the receiving side is live. A muff the kicking side recovers is theirs, but
    they cannot advance it.
  - The kicking side touching the ball first beyond the line gives the receiving side the ball there.
  - A fair catch is dead where it is caught.
  - A missed field goal goes to the other side at the spot of the kick (GR-12, as now).
- **The kickoff** is GR-2's 2026 rules, unchanged.

## Requirements

| ID | Requirement | Check |
| --- | --- | --- |
| KP-1 | **A kick is a snap.** Every field goal, try kick, punt and kickoff is played by the play engine: its formation, each man's job and path, his PAST, a matchup from its table whenever he meets someone, and the engine's movement and contact rules. Nothing about a kick is decided outside the play, and nothing in it is random (MX-3, MX-22). The pieces in the table above go. | Auto |
| KP-2 | **The kicking units as football lines them up**: the punt formations of the special teams book (GK-35: the spread with its protector, the shield, the rugby punt, max protect backed up) and the field goal and try's line, wings, holder and kicker, each place filled from the depth chart as any package is (GK-31). The block and return units the same, by their calls. | Auto |
| KP-3 | **The rules of the formation and the release**, above: only the ends go before the kick; the rest block until it is away and then cover; no defender lines up over the snapper; no leaping. | Auto |
| KP-4 | **The operation is men's motions.** The long snap is the snapper's throw to a target (his passing against the snap as a prop: its distance) and the take is the punter's or holder's catch, as any throw and catch are; the get-off and the kick are the kicker's motion, timed by his PAST. A low or wide snap, a fumbled take or a slow get-off costs the time it costs, and a block can come from that. | Auto · Report |
| KP-5 | **The protection is pass protection and the rush is the pass rush**: the same blocking jobs (the zone set back, the gap set, the wings hinging, the protector picking up the man free) and the same pass-rush tables, the rushers by the block call (up the middle, off the edge, all out) and their designed paths as a defence's designed rush is (GK-17b). | Auto · Report |
| KP-6 | **A block is a hand in the ball's path.** A rusher who gets there goes for the spot the ball will pass (a prop where the kick leaves the foot, its height by where that kick goes). Only a man whose reach (his body, his arms, his spring) is in the path as the ball passes has a matchup for it (`blockKick`, without the leap). Won, the kick is blocked and is a loose ball (KP-11) going where the hand sent it; nobody there, the kick is not touched. A rusher into the kicker draws a flag only if an official sees it (GR-10, MX-22). | Auto · Report |
| KP-7 | **The kick goes where the kicker's matchup sends it**: his kicking against the kick as a prop (MX-30: the distance, the angle, the snap and hold he got) sets its direction, height and length (MX-11: an outcome is an action), and the ball then flies as any ball does. A field goal is good when its path goes between the posts and over the bar. A punt and a kickoff come down where their flight takes them. | Auto · Report |
| KP-8 | **Coverage is men chasing a ball and a man.** The gunners' release against their jammers is a release matchup (as a receiver's off the press), then they chase where the ball is coming down and the man under it. The rest release when the ball is away and cover down their lanes (the chasing job toward the returner, each keeping his lane), the punter last. | Auto |
| KP-9 | **The returner reads it and decides** (MX-5, and a man's own call by what he sees): his reading against the kick for where it comes down, then by what he really sees there (the cover's distance and pace, the spot against his 10 and the end zone) he fair catches, lets it go, or catches it and runs. The catch is his catching against the ball (its hang and spin), and a loss is a muff. | Auto · Report |
| KP-10 | **The return is the same play carried on**: from the catch, every man where the play has him, the return's design as its blockers' paths (middle, a wall, the reverse), run blocking against the cover getting off blocks, tackles as everywhere (GM-19). | Auto · Report |
| KP-11 | **A ball on the grass is a loose ball**: a punt let go, an onside kick, a blocked kick, a muff. It moves as the engine moves a loose ball, from its speed and spin, and the men go for it by their jobs; men arriving together are one matchup (MX-19). The rules above say who may advance it, what downing it near the goal line does, and when it is a touchback. | Auto · Report |
| KP-12 | **The kickoff in the same engine**: GR-2's lines, nobody on the cover moving until the ball lands or is touched in the landing zone, and the return from there (KP-10). The onside kick is a ball kicked to bounce (KP-7, KP-11) and the two lines going for it, the hands team as the return's call. The touchback read stays GR-2c. | Auto · Report |
| KP-13 | **Fakes from the formation**: the fake run and pass (GK-35) are today offensive plays from a shotgun set, run by the kicking unit. They start from the kicking formation itself instead, so before the snap a fake looks the same as the kick, and the defence's read of it is the read it makes on any play. | Auto |
| KP-14 | **The calls feed it as now**: the fourth-down decision, the special teams calls (GK-35), the punt's aim (GK-36) and the return's call are made as now. They now act through the men (where the punter aims, which way the wall sets, who rushes) and not through formulas. | Auto |
| KP-15 | **The picture draws the record**: the kicking scenes go; every man is where the engine had him, in the same poses, the same weight and the same cameras as any play (AN-49, WN-12). | Lab |
| KP-16 | **Measured, not tuned to targets**: the report prints field goals made by distance, blocks a game, punts' gross and net yards and hang time, fair catches, return yards, touchbacks and the kickoff's spots before and after, with the NFL's as a signal. Anything off is moved by the tables and the levers (MX-12), never by an odds term. | Report |

## Interpretations to confirm

1. **The bounce.** GR-14c says every bounce scatters the ball. With no random numbers, where does the scatter come
   from? I'd make each bounce the ball's own matchup against the ground (its spin as its numbers, the ground as a prop,
   as the kick is), so it scatters by a table and not a die. The other reading: a bounce is plain physics from the
   spin and the angle, with no scatter.
2. **Wind and weather**: there are none in the game now, and this keeps it so. Say if a kick should face wind.
3. **The long snap uses the snapper's passing skill and the take his catching** (MX-2 has no snapping skill). Say if
   the long snapper should have a skill of his own.
4. **Six on a side.** NFL.com's write-up also mentions a limit of six defenders on either side of the snapper on a
   kick, but the wording there is unclear. I'd leave it out unless you want it.
5. **Balance will move**: blocks, field goals made, punt and return yards and touchbacks will all change when the
   kicks are played. As with the calling, I'd run seasons forward and report them against the NFL's signals before
   touching any table.
6. **The kicking scenes go entirely**, including the hold and the kick's own poses, which would be drawn from the
   engine's record with the existing kick and hold moves.

## Sources

- [Gunner (American football)](https://en.wikipedia.org/wiki/Gunner_(American_football)): only the end men on the line
  may go beyond it before the kick (the NFL's rules digest).
- [NFL.com: punt-formation penalty protects the long snapper](https://www.nfl.com/news/new-safety-rules-punt-formation-penalty-protects-long-snapper-0ap3000000482729):
  defenders within a yard of the line outside the snapper's shoulders on any kick; no pushing into the formation.
- [Fox Sports Radio: the NFL bans leaping the line on field goals](https://foxsportsradio.iheart.com/featured/fox-sports-radio/content/2017-03-28-nfl-bans-leaping-the-line-on-fg-attempts/) (2017).
- [Special Teams Weekly: operation times](https://specialteams.beehiiv.com/p/optime): a field goal 1.3 s snap to foot;
  a punt 2.0 s (0.7 s to his hands, 1.3 s get-off).
- [Gridiron Strategies: the spread punt](https://gridironstrategies.com/article/schemes-and-techniques-for-success-with-the-spread-punt):
  the alignment, the zone protection, the coverage lanes.
- [Punt (gridiron football)](https://en.wikipedia.org/wiki/Punt_(gridiron_football)) and
  [Muffed punt](https://en.wikipedia.org/wiki/Muffed_punt): a blocked punt behind the line, first touching, the fair
  catch, a muff recovered by the kicking side not advanced.
