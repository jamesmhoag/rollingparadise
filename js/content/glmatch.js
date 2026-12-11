// Globall's matchups (docs/GLOBALL.md GE-8 … GE-24; docs/MATCHUPS.md), every meeting on the pitch as data the tuner
// edits (Build → Tuner → Globall matchups), in Grid Iron's form (gridmatch.js): an engager (his skill: a) against the
// engaged (b: a player's skill, or the ball, a thing with numbers of its own: how hard a ball it is to take, to strike),
// four plays and four counters, one on each trait, and rel: for each play, how each counter stands to it (power,
// agility, speed, technique): L the engaged loses (the play's result), E he escapes it (nobody wins: the timing and
// the ground stand), C he counters it (his own result). No odds anywhere: what happens is the men's PAST in their
// skills, the ball's numbers, where everyone is, and these tables.
import { mk } from './gridmatch.js';

// (balanced: only one play of four can be countered, by the counter opposite it; the rest escape at worst)
const SURE = { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EECL' };
// (a hard thing to do: each play is countered by two of the four, escaped by one, wins against one)
const HARD = { pow: 'LCEC', agi: 'CLCE', spd: 'ECLC', tec: 'CECL' };

export const GL_MATCH = {
  duel: mk('Taking a man on: the carrier against his marker', 'dribbling', 'tackling',
    [['Shoulder', 'holds him off with the body and goes through: past'], ['Spin', 'turns round him on the ball: past'], ['Knock and run', 'pushes it by him and outruns him: past'], ['Step-over', 'sells him one way, goes the other: past']],
    [['Shoulder', 'a body into him: the ball won clean'], ['Jockey', 'stays with him, then steals it as he over-runs it'], ['Slide', 'slides in through the ball: won, the ball loose'], ['Poke', 'a toe in at it: knocked loose']]),
  shield: mk('Keeping it under a mark: the carrier\'s back to his man', 'dribbling', 'tackling',
    [['Back in', 'the body between man and ball: kept'], ['Roll', 'turns away from him: kept'], ['Quick feet', 'moves it away from the foot: kept'], ['Sole', 'rolls it under the sole: kept']],
    [['Lean', 'leans through his back: knocked off it'], ['Round', 'comes round the side: nicked'], ['Nip in', 'darts in at it: nicked'], ['Toe', 'a toe through his legs: poked away']], 1, SURE),
  foul: mk('A tackle gone in and missed: did it take the man?', 'dribbling', 'tackling',
    [['Through', 'rides into him: fouled'], ['Over', 'the leg over it: caught, fouled'], ['Pace', 'by him at speed: clipped, fouled'], ['Draw', 'draws it, the contact his: fouled']],
    [['Pull out', 'pulls out of it: no contact'], ['Ball first', 'gets a touch on the ball: fair'], ['Stay up', 'stays on his feet: no contact'], ['Clean', 'times it: fair']], 1,
    { pow: 'LEEC', agi: 'ELCE', spd: 'ECLE', tec: 'CEEL' }),
  cut: mk('A pass against the man who can get to it: through, deflected or cut out', 'passing', 'reading',
    [['Driven', 'pace through him: by'], ['Bent', 'curled round him: by'], ['Quick', 'played before he is set: by'], ['Weighted', 'into the gap he left: by']],
    [['Block', 'the body in the way: cut out'], ['Stretch', 'a leg out at it: cut out'], ['Jump it', 'steps in front of the man: cut out'], ['Anticipate', 'read it from the passer\'s eyes: cut out']]),
  kick: mk('The pass itself: the passer against how hard a ball it is to play (its length, a man on him, the weight it needs)', 'passing', 'passing',
    [['Driven', 'struck true: on its man'], ['Bent', 'curled round: on its man'], ['Quick', 'away at once: on its man'], ['Weighted', 'just so: on its man']],
    [['Overhit', 'too long: past him'], ['Wide', 'off line: away from him'], ['Short', 'underhit: short of him'], ['Behind', 'behind his run: off line']], 1,
    { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EECL' }),
  receive: mk('The first touch: the receiver against the ball as it comes (its pace, its height, a bounce, a man on him)', 'receiving', 'receiving',
    [['Strong', 'the body over it: dead at his feet'], ['Adjust', 'moves to it as it moves: at his feet'], ['On the move', 'takes it in stride: away with it'], ['Cushion', 'gives with it: at his feet']],
    [['Pace', 'too hard: off him'], ['Bobble', 'a bad bounce: off his shin'], ['Pressure', 'a man on him: hurried'], ['Spin', 'spins off the foot']], 1, SURE),
  strike: mk('The strike: the shooter against how hard a shot it is (the distance, the angle, a man on him, the ball as it comes)', 'shooting', 'shooting',
    [['Driven', 'through it with the laces: where he meant'], ['Curled', 'bent round: where he meant'], ['First time', 'hit as it comes: where he meant'], ['Placed', 'side foot, picked out: where he meant']],
    [['Pressure', 'snatched at with a man on him: off'], ['Angle', 'too tight: off'], ['Awkward', 'on the bounce, off balance: off'], ['Distance', 'too far: off']], 1, HARD),
  block: mk('A shot against the man in its line', 'shooting', 'tackling',
    [['Driven', 'through him: by'], ['Round', 'bent round him: by'], ['Quick', 'hit before he is set: by'], ['Placed', 'past his foot: by']],
    [['Body', 'the body in the way: blocked'], ['Stretch', 'a leg out: blocked'], ['Close', 'closes it down: blocked'], ['Read', 'reads it: blocked']]),
  read: mk('The goalkeeper reading the shot: the shooter hides it, the keeper sees it', 'shooting', 'keeping',
    [['Power', 'no time to read it: wrong-footed'], ['Disguise', 'looks one way, hits the other: wrong-footed'], ['Early', 'hit before he is set: wrong-footed'], ['Eyes', 'never looks at the corner: wrong-footed']],
    [['Set', 'set on his toes: on time'], ['Shuffle', 'across with it: on time'], ['Spring', 'off early to it: a step ahead'], ['Read', 'reads the hips: a step ahead']], 1, SURE),
  save: mk('The save: the shot against the goalkeeper who has got to it', 'shooting', 'keeping',
    [['Power', 'through his hands: in'], ['Dip', 'dips over him: in'], ['Pace', 'by him before the hands: in'], ['Corner', 'into the side netting past him: in']],
    [['Strong hands', 'held'], ['Fingertips', 'tipped round'], ['Quick', 'up at it: held'], ['Hands', 'gathered in: held']]),
  aerial: mk('A ball in the air: the attacker against the defender for it', 'heading', 'heading',
    [['Power', 'climbs above him: his'], ['Twist', 'turns his neck to it: his'], ['Run', 'arrives on it at pace: his'], ['Timing', 'up at the right moment: his']],
    [['Back in', 'into his back: the defender\'s'], ['Front', 'steps across him: the defender\'s'], ['Attack', 'goes for it first: the defender\'s'], ['Read', 'reads the flight: the defender\'s']]),
  claim: mk('The goalkeeper coming for a cross through the crowd', 'keeping', 'heading',
    [['Strong', 'up through them: caught'], ['Reach', 'at full stretch: caught'], ['Quick', 'there first: caught'], ['Clean', 'into the gloves: caught']],
    [['Crowd', 'bumped in the air: missed'], ['Flick', 'flicked away from him: missed'], ['Pace', 'by him: missed'], ['Dip', 'dips under him: missed']]),
  line: mk('A run in behind: the forward against the line holding him offside', 'running', 'reading',
    [['Burst', 'goes on the pass, past them: in behind'], ['Curve', 'bends the run along the line: in behind'], ['Pace', 'outruns it: in behind'], ['Timed', 'level as it is played: in behind']],
    [['Hold', 'holds the line: offside'], ['Step up', 'steps up together: offside'], ['Drop', 'drops with him: no way in'], ['Read', 'sees it coming: offside']]),
  vision: mk('The man on the ball reading the pitch against the man on him: what he sees', 'reading', 'marking',
    [['Head up', 'sees the whole pitch: the best of it'], ['Scan', 'looked before it came: the best of it'], ['Quick', 'sees it at once: the best of it'], ['Eye', 'sees the pass nobody else did: the best of it']],
    [['Close', 'on him at once: a beat late'], ['Show', 'shows him one way: a beat late'], ['Press', 'no time on it: a beat late'], ['Bait', 'leaves a man open on purpose: plays the one they wanted']], 1,
    { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EECL' }),
  pen: mk('A penalty: the kicker against the goalkeeper', 'shooting', 'keeping',
    [['Blast', 'hard and high: in'], ['Wrong foot', 'sends him the wrong way: in'], ['Stutter', 'stops in the run-up: in'], ['Corner', 'tucked inside the post: in']],
    [['Stand tall', 'big and still: saved'], ['Dive', 'the right way: saved'], ['Early', 'off his line first: saved'], ['Read', 'reads the hips: saved']], 1,
    { pow: 'LEEE', agi: 'ELEC', spd: 'EELE', tec: 'ECEL' }),
};
