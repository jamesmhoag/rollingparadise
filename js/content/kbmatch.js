// Kickball's matchups (docs/MATCHUPS.md, "Kickball"), every meeting in a play as data the tuner edits (Build → Tuner →
// Kickball matchups), in Grid Iron's form (gridmatch.js): an engager (his skill: a) against the engaged (b: a player's
// skill, or the ball, a thing with numbers of its own), four plays and four counters, one on each trait, and rel: for
// each play, how each counter stands to it (power, agility, speed, technique): L the engaged loses (the play's result),
// E he escapes it (nobody wins: what the timing and the ground say stands), C he counters it (his own result).
// No odds anywhere in a play: what happens is the men's PAST in their skills, the ball's numbers, and these tables.
import { mk, BASIC } from './gridmatch.js';

export const KB_MATCH = {
  read: mk('The roll against the kicker\'s read: the roller hides it, the kicker sees it', 'rolling', 'reading',
    [['Heat', 'a fast one straight at the plate: by them before the foot comes through'], ['Spin', 'a curve away off the plate: kicked off the toe'], ['Quick', 'rolled before they are set: late on it'], ['Paint', 'on the edge of the zone: kicked at off balance']],
    [['Sit on it', 'waits on the pace: square to it'], ['Stay back', 'lets the spin come to the foot: square to it'], ['Early foot', 'set from the first step: on time'], ['Good eye', 'sees the edge: kicks only what is in']], 1,
    { pow: 'LCLE', agi: 'ELEL', spd: 'LELC', tec: 'ELEL' }), // (balanced: a roll fools a kicker who reads the wrong thing as well as the same thing, and is only read in full off the heat and the quick roll: half fooled, three in eight part read, one in eight read)
  control: mk('The roller\'s control: putting it where it is meant to go, tired or not', 'rolling', 'rolling',
    [['Power', 'through the arm: on its line'], ['Touch', 'a feel for it: on its line'], ['Tempo', 'quick and repeated: on its line'], ['Mechanics', 'the same every time: on its line']],
    [['Fatigue', 'the arm drops: drifts a line'], ['Slip', 'off the fingers: drifts a line'], ['Rush', 'too quick: drifts a line'], ['Strain', 'forced: drifts a line']]), // (the engaged is the roller's tiredness and how hard a roll it is, a thing: fresh, a good roller is rarely off; tired, often)
  launch: mk('The kick itself: the foot against the ball as it was rolled (its pace, its spin, how well the kicker read it)', 'kicking', 'kicking',
    [['Drive', 'through the ball with everything: further'], ['Lift', 'under it just so: up into the air'], ['Snap', 'a quick foot: on a line'], ['Sweet spot', 'exactly the kick meant']],
    [['Dead', 'dead off the foot: no carry'], ['Under', 'gets under the foot: up and short'], ['Over', 'on the foot before it is set: topped into the ground'], ['Spin', 'spins off the side of the foot: sliced']]), // (the engaged is the ball, a thing: harder the faster the roll, the further off the kick, a misread delivery; easier off a spent arm. What the winning play or the counter is shapes the flight)
  block: mk('The catcher blocking a hard roll off the plate (a fast one, a bounce in the dirt) with runners on', 'catching', 'catching',
    [['Smother', 'down on it: in front'], ['Slide', 'across to it: in front'], ['Quick', 'the glove there first: held'], ['Soft', 'gives with it: held']],
    [['Skips', 'skips off the dirt past him'], ['Kicks', 'kicks off the shin pad away'], ['Pace', 'by him before he is down'], ['Spin', 'spins off the glove to the backstop']], 1,
    { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EECL' }), // (balanced: only a catcher reaching softly for it lets one get by, off a ball with pace)
  place: mk('The kick placed against the field: the kicker finds a gap, the fielders are set for it', 'kicking', 'reading',
    [['Drive', 'hit hard through the gap'], ['Steer', 'turned away from the fielder'], ['Pull', 'pulled early into the hole'], ['Place', 'put where nobody is']],
    [['Shade', 'shifted toward the kicker\'s side'], ['Read the foot', 'sees the plant foot and moves'], ['Deep', 'played back for it'], ['Set', 'in the right place already']]),
  jump: mk('The fielder\'s first step: reading the ball off the foot', 'reading', 'kicking',
    [['Commit', 'goes at once, hard: a great jump'], ['Angle', 'takes the right angle from the first step'], ['Quick', 'off at the sound of the kick'], ['Read', 'sees the spin and the line: the best route']],
    [['Hard', 'off the foot harder than it looked: a step in, then back'], ['Slice', 'it curls away: a step the wrong way'], ['Sudden', 'too quick to read: a beat late'], ['Disguised', 'the foot hid it: a beat late']]),
  catch: mk('The catch: the fielder against the ball as it comes down (on the run, a dive, a leap)', 'catching', 'catching',
    [['Strong', 'takes it through it, held'], ['Adjust', 'turns to it as it moves, held'], ['On the run', 'takes it in stride, held'], ['Soft hands', 'gives with it, held']],
    [['Off the heel', 'hits the heel of the glove: out'], ['Tails away', 'moves late: past the glove'], ['Too quick', 'on him before the glove: off it'], ['Spin', 'spins out of it']], 1,
    { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EECL' }), // (balanced: a ball he is under is only dropped off soft hands that give too much; never off one taken strongly, adjusting or on the run)
  dive: mk('A diving catch: the fielder laid out for it against the ball', 'catching', 'catching',
    [['Lay out', 'full length: in the glove'], ['Slide', 'down and under it: in the glove'], ['Sprint', 'one more stride and a dive: in the glove'], ['Backhand', 'the glove turned to it: in the glove']],
    [['Short', 'drops in front of the glove'], ['Past', 'past the end of the glove'], ['Jarred', 'out as he hits the ground'], ['Tip', 'off the end of the glove']]),
  wall: mk('At the wall: the leap with the glove over the top against the ball going out', 'catching', 'catching',
    [['Climb', 'up the wall and over it: taken back'], ['Timing', 'up at the moment: taken back'], ['Leap', 'a running leap: taken back'], ['Reach', 'the glove turned over the top: taken back']],
    [['Over', 'clears the glove by inches'], ['Tail', 'away from the glove at the end'], ['Carry', 'carries on past the leap'], ['Off the glove', 'off the top of the glove and over']]),
  field: mk('A ball on the ground: the fielder against the hop', 'catching', 'catching',
    [['Charge', 'comes in on it: taken on the big hop'], ['Glove side', 'moves to it: in the glove'], ['Range', 'gets in front of it'], ['Soft hands', 'gives with the short hop']],
    [['Short hop', 'between hops: bobbled'], ['Bad hop', 'off a seam: bobbled'], ['Pace', 'too hard: through him'], ['Spin', 'spins off the glove']], 1,
    { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EECL' }), // (balanced: a ball is only bobbled off a careful fielder's soft hands on a bad hop, never off one charging or ranging to it)
  throw: mk('The throw: on the bag, against how hard a throw it is (the distance, on the run, off balance)', 'throwing', 'throwing',
    [['Gun', 'on a line: on the bag'], ['On the run', 'off balance and true: on the bag'], ['Quick', 'out fast: on the bag'], ['Accurate', 'right to the chest: on the bag']],
    [['Sails', 'off line: the cover pulled off the bag'], ['Tails', 'in the dirt: the cover digs it out late'], ['Rushed', 'hurried: wide'], ['Off', 'away from him: gets by']], 1,
    { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EECL' }), // (balanced: only a careful throw can get away from him; the rest are at worst off line)
  force: mk('A race to the bag on a force, close: the cover stretching for it against the runner', 'tagging', 'running',
    [['Stretch', 'long to it: the ball there first, out'], ['Footwork', 'off the bag the right way: out'], ['Quick', 'the foot down at once: out'], ['Scoop', 'takes the throw in the dirt: out']],
    [['Lunge', 'the last stride long: safe'], ['Turn', 'round the stretch: safe'], ['Burst', 'flat out through it: safe'], ['Lean', 'beats it by a lean: safe']]),
  tag: mk('A tag: the fielder on the bag with the ball against the runner sliding in', 'tagging', 'sliding',
    [['Block', 'down in front of the bag: out'], ['Swipe', 'a quick swipe at the hand: out'], ['Quick tag', 'down on the lead foot: out'], ['Sweep', 'the glove where the slide goes: out']],
    [['Through', 'through the tag to the bag: safe'], ['Hook', 'round the tag to the corner of the bag: safe'], ['Under', 'in under it: safe'], ['Pop up', 'slides and pops up past it: safe']]),
  charge: mk('Into the catcher at the plate: the catcher holding on against the runner coming in', 'tagging', 'sliding',
    [['Brace', 'braced for it: held on, out'], ['Roll', 'rolls with it: held on, out'], ['Quick', 'the tag down first: out'], ['Secure', 'the ball held in both hands: out']],
    [['Shoulder', 'through him: the ball jarred loose'], ['Spin', 'round him to the plate'], ['Dive', 'over him to the plate'], ['Swipe', 'the ball knocked out of the glove']], 1,
    { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EECL' }), // (balanced: a man braced or rolling with it is not knocked loose; jarred loose only off a quick or careless tag)
  steal: mk('A steal: the runner off with the roll against the catcher\'s throw', 'running', 'throwing',
    [['Jump', 'a great jump: in easily'], ['Read', 'off on the roller\'s first move'], ['Burst', 'flat out: in ahead of it'], ['Slide', 'a good slide: in under it']],
    [['Pop', 'up and throwing at once: out'], ['Arm', 'a gun: out'], ['Quick', 'quick out of the glove: out'], ['Accurate', 'right on the bag: out']]),
  send: mk('A base coach and runner reading whether to go: against the fielder with the ball', 'reading', 'throwing',
    [['Read', 'sees the arm and the angle: right'], ['Instinct', 'feels it: right'], ['Jump', 'a quick decision: right'], ['Eye', 'reads the fielder\'s feet: right']],
    [['Big arm', 'the arm was stronger than it looked: sent into an out'], ['Feint', 'looked to be throwing elsewhere: sent into an out'], ['Quick', 'out of the glove too quick: sent into an out'], ['Disguised', 'hid it: held when he would have made it']]),
};
