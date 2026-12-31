// MX-21 Grid Iron's matchups, every one of them, as data the tuner edits (Build → Tuner → Grid Iron matchups). Each is
// an engager (his skill: a) against the engaged (b). The engager brings four plays and the engaged four counters, one
// on each trait (pow power, agi agility, spd speed, tec technique), each with its name and what it does when it comes
// off. rel: for each play, how each counter stands to it, in the order power, agility, speed, technique: L the engaged
// loses (the play's result), E he escapes it (nobody wins), C he counters it (his own result, and the next roll his).
// The basic pattern: the counter on the play's own trait loses to it, the opposite one (power and agility, speed and
// technique) counters it, the other two escape it: with even men a quarter won, a half escaped, a quarter countered.
// phases: how many plays in a row the engager must win for the matchup's end result (each a roll of its own).
// No odds anywhere: what happens is the plays, the counters, the men's PAST in their skills, and these tables.
export const TRAITS = ['pow', 'agi', 'spd', 'tec'];
export const BASIC = { pow: 'LCEE', agi: 'CLEE', spd: 'EELC', tec: 'EECL' };
export const mk = (about, a, b, plays, counters, phases = 1, rel = BASIC) => ({ about, a, b, phases, plays: Object.fromEntries(TRAITS.map((m, i) => [m, { name: plays[i][0], does: plays[i][1] }])), counters: Object.fromEntries(TRAITS.map((m, i) => [m, { name: counters[i][0], does: counters[i][1] }])), rel: { ...rel } });

export const GRID_MATCH = {
  runblock: mk('A run block: the blocker on the man in front of him', 'blocking', 'defending',
    [['Drive', 'moves him back off the ball: the hole opens'], ['Scoop', 'turns him sideways out of the lane'], ['Reach', 'gets to his outside shoulder first and seals him'], ['Leverage', 'a little of each: inside hands, low pads']],
    [['Anchor', 'stands him up and gives no ground, then pushes the pile back'], ['Rip', 'swims under and off the block toward the ball'], ['Slant', 'beats him across his face to the gap'], ['Read', 'feels where the play goes and fills it']], 1,
    { ...BASIC, pow: 'LEEE', agi: 'ELEE' }), // (balanced: a drive and a scoop with a man's weight behind them are only escaped, not turned round; a reach and leverage can be)
  passrush: mk('A pass rush: the rusher on his protector', 'defending', 'blocking',
    [['Bull', 'drives him back into the passer\'s lap'], ['Spin', 'spins off him inside or out'], ['Speed', 'runs the arc round him'], ['Hands', 'swats his hands down and slips by']],
    [['Anchor', 'sits down on the bull rush and stops it dead, then turns him'], ['Mirror', 'slides with him, square, and rides him past'], ['Kick slide', 'gets depth and pushes the speed rush wide past the passer'], ['Punch', 'gets his hands on first and controls him']], 1,
    { pow: 'LEEC', agi: 'ELCE', spd: 'ECLE', tec: 'CEEL' }), // (P2 pilot, docs/GRIDIRON-LEVERAGE-PROPOSAL.md: the opposite traits meet head on, an escape the stronger man turns his way (MX-9), so a better rusher wins more and a better blocker counters more; the counters on the unrelated traits: the punch on the bull, the kick slide on the spin, the mirror on the speed rush, the anchor on the hands. Even men still a quarter, a half, a quarter)
  tackle: mk('A tackle: the tackler on the man with the ball', 'tackling', 'carrying',
    [['Hit', 'a shoulder through him: stopped where he stands, driven back'], ['Strip', 'an arm at the ball as he wraps'], ['Dive', 'at the legs: down, falling forward'], ['Wrap', 'arms round him, a sure tackle']],
    [['Stiff arm', 'the arm in his face: out of it, the tackler on the grass'], ['Spin', 'spins out of the arms'], ['Sprint', 'outruns the angle'], ['Cut', 'a step one way and away the other']], 1,
    { ...BASIC, pow: 'LEEE', spd: 'EELE' }), // (balanced: a square hit and a dive at the legs cannot be counter-punched, only escaped, as the strip and the wrap can)
  // MX-25 a tackle by where it comes from. From the side or from behind the runner has no answer that turns the
  // tackler round (nothing counters: he goes on forward, goes away to the side, or escapes it); the low one from there
  // is a trip, played against gravity (MX-26). Tripped, stumbling, he has only his balance left against the next man.
  tackleSide: mk('A tackle from the side: the tackler across the runner\'s path', 'tackling', 'carrying',
    [['Drive across', 'hits him across his line: down sideways'], ['Strip', 'an arm at the ball as he goes by'], ['Trip', 'at his legs as they pass: a trip'], ['Wrap', 'arms round him from the side']],
    [['Lower and drive', 'drops his pads and drives on forward through it'], ['Cut away', 'steps away from him to the far side'], ['Burst', 'outruns the angle, forward'], ['Shrug', 'shrugs him off']], 1,
    { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EEEL' }),
  tackleBehind: mk('A tackle from behind: the chaser catching the runner', 'tackling', 'carrying',
    [['Drag down', 'hauls him down from behind: he falls forward'], ['Punch out', 'punches at the ball from behind'], ['Ankle tap', 'taps his heel: a trip'], ['Jersey', 'gets a hold of the back of him']],
    [['Drive on', 'keeps his legs going, dragging him forward'], ['Spin out', 'spins away to the side'], ['Pull away', 'pulls away from him, forward'], ['Lean', 'leans forward out of his grasp']], 1,
    { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EEEL' }),
  tackleTripped: mk('A tackle on a man stumbling from a trip', 'tackling', 'carrying',
    [['Hit', 'hits him while he is off balance'], ['Strip', 'goes for the ball'], ['Shove', 'shoves him on over'], ['Wrap', 'wraps him up']],
    [['Brace', 'braces against it'], ['Twist', 'twists away'], ['Stumble on', 'stumbles on forward'], ['Recover', 'finds his feet']], 1,
    { pow: 'LLEE', agi: 'LLEE', spd: 'ELLE', tec: 'EELL' }),
  wrapped: mk('A tackle\'s second phase: the runner wrapped up, still going', 'tackling', 'carrying',
    [['Drive down', 'puts him on the ground'], ['Twist', 'turns him down'], ['Trip', 'takes the legs'], ['Roll', 'rolls him over']],
    [['Leg drive', 'drives on for more ground, then out of it'], ['Twist out', 'twists free'], ['Lunge', 'lunges on and away'], ['Balance', 'keeps his feet and goes on']]),
  // (the owner, 22 December, docs/GRIDIRON-LEVERAGE-PROPOSAL.md: in press and in man the cover is the one who engages,
  // he jams and he mirrors (MX-4: anyone can be either), so his own edge acts as a route's receiver's does (MX-13): a
  // better corner gets out of being beaten. In zone the receiver engages: the route, below)
  mirror: mk('A cover on his man, in press and in man: he engages (the jam at the line, then staying on him at each break)', 'defending', 'running',
    [['Jam', 'gets hands on him and knocks him off his line'], ['Mirror', 'turns with him at the break'], ['Trail', 'runs with him, on his hip'], ['Read', 'reads the route and sits on it']],
    [['Release', 'rips through the jam'], ['Break', 'cuts away at the break'], ['Stem', 'runs by him'], ['Craft', 'sells one way, goes the other']]),
  route: mk('A route against the man covering it, at the release and each break', 'running', 'defending',
    [['Release', 'through the jam'], ['Break', 'cuts away at the break'], ['Stem', 'runs past him'], ['Craft', 'sells one way, goes the other']],
    [['Jam', 'gets hands on and knocks him off his line'], ['Undercut', 'jumps the break and sits under the route'], ['Trail', 'runs with him step for step'], ['Read', 'reads the route and is there first']]),
  // GM-13g GM-13j the passer feeling the pressure: a check against the situation (the pocket with a man in it), not the
  // rusher. His calls: tuck it (out of the pocket a little way, still a passer), away from it (a step away for his next
  // read), spooked (the throw to the read he is on, whatever is there), stay in it and keep reading (the throw-away in
  // its place only through his reads with the drive not on the line, GM-13h). The situation's ways are what the
  // pressure turns out to be; nothing he decides changes it
  feel: mk('The pocket\'s feel: the passer reading the rush coming at him (a man free, or a block driven back at him) in the area round him, before it is on him (against the situation)', 'reading', 'reading',
    [['Step up', 'up into the pocket, away from it'], ['Slide', 'along the pocket, away from it'], ['Out', 'out of the pocket by the best way open: up the field, out the side or round the back'], ['Hang in', 'feels it and stays, on his read']],
    [['Bears down', 'it comes straight on'], ['Wraps round', 'it comes round the edge of the pocket'], ['Gets there', 'it is on him sooner than it felt'], ['Unseen', 'it comes from where he is not looking']], 1),
  duress: mk('The passer feeling the pressure: a rusher on his way, or a block pushed into him (against the situation)', 'passing', 'reading',
    [['Tuck it', 'out of the pocket a little way, still looking to throw'], ['Away from it', 'a step away from it for his next read'], ['Spooked', 'throws to the read he is on, whatever is there'], ['Stay in it', 'keeps reading (through his reads: throws it away)']],
    [['Bears down', 'it comes straight on'], ['Wraps round', 'it comes round the edge of the pocket'], ['Gets there', 'it is on him sooner than it looked'], ['Hangs', 'it sits there, in his eyes']], 1,
    { pow: 'LCLE', agi: 'CLEL', spd: 'LELC', tec: 'ELCL' }), // (with even men: a half done well, a quarter turned on him, a quarter nothing in it)
  // GM-13m a man in coverage and the passer on the move (against the situation, the passer a prop: where he is and how he
  // is going): his number how far out of the man's look the passer is (a zone man faces the passer, a man-to-man one his
  // receiver). Seen, he comes off his job for him; nothing in it, not till the passer is over the line; turned, he stays
  // with his job and sees it only a full recovery after that. Nothing he does changes the passer
  qbeye: mk('A man in coverage seeing the passer take off (against the situation)', 'defending', 'reading',
    [['Eyes in', 'sees him go and comes'], ['Peek', 'a look back from his man'], ['Feel', 'hears the crowd, turns'], ['Squeeze', 'sinks under his man toward the passer']],
    [['Out of sight', 'behind him'], ['Late break', 'goes once he is gone'], ['Throw look', 'still looking to throw'], ['Lost', 'in the bodies']]),
  // GM-47 staggered in a block: his balance against gravity, the prop's number his tiredness (1 − his legs): fresh he
  // always keeps his feet; the more spent, the more often he is flattened (won or nothing in it, he stays up; turned, down)
  balance: mk('A man staggered in a block keeping his feet (against his own tiredness)', 'defending', 'defending',
    [['Sit down in it', 'drops his weight'], ['Give ground', 'steps back under himself'], ['Turn it', 'spins off the push'], ['Hand down', 'a hand to the grass']],
    [['Driven over', 'the push takes him back'], ['Legs go', 'his legs are not under him'], ['Off balance', 'his feet caught'], ['Twisted', 'turned as he goes']], 1,
    { pow: 'LCLE', agi: 'CLEL', spd: 'LELC', tec: 'ELCL' }),
  sack: mk('The rush on the passer, once there', 'defending', 'passing',
    [['Bull', 'drives him down'], ['Swipe', 'an arm at the ball: it comes out'], ['Chase', 'runs him down'], ['Contain', 'wraps him up in the pocket']],
    [['Step up', 'steps into the pocket, out of the arms'], ['Spin out', 'spins out of it, on the move'], ['Escape', 'runs from it, out of the pocket'], ['Get it out', 'gets rid of the ball as he is hit']], 1,
    { ...BASIC, pow: 'LEEE', tec: 'EEEL' }), // (balanced: a man driving through him or wrapping him up in the pocket can be slipped, not turned round)
  ball: mk('The play on the ball at the catch point: the cover against the receiver', 'defending', 'catching',
    [['Hit', 'hits him as it arrives: the ball out'], ['Rake', 'an arm through his hands'], ['Undercut', 'in front of him for it'], ['High point', 'up over him for it']],
    [['Strong hands', 'takes it through the contact'], ['Adjust', 'turns to it away from the cover'], ['Run through', 'catches it in stride, the cover beaten'], ['Box out', 'keeps the cover behind him']], 1,
    { ...BASIC, pow: 'LEEE', tec: 'EEEL' }), // (balanced: a hit as it arrives, or a high point over him, can be held on through but not turned into the cover beaten)
  scramble: mk('Two men on a loose ball', 'carrying', 'carrying',
    [['Smother', 'falls on it'], ['Scoop', 'picks it up on the bounce'], ['Race', 'gets there first'], ['Secure', 'covers it up']],
    [['Rip', 'rips it out of the pile'], ['Poke', 'pokes it away'], ['Beat him', 'beats him to it'], ['Strip', 'takes it off him']]),
  check: mk('A read at a distance: what one man shows the other (a fake, a stem, a blitz, a look)', 'running', 'reading',
    [['Sell', 'sells it hard: he bites'], ['Hesitate', 'a hitch: he is frozen'], ['Burst', 'goes before he can see it'], ['Disguise', 'hides it till late']],
    [['Sit', 'stays home and is not moved'], ['Mirror', 'goes where he goes'], ['Jump', 'reads it early and is ahead of it'], ['Key', 'reads the giveaway and knows']]),
  adjust: mk('A ball off the receiver: him against the throw', 'catching', 'passing',
    [['Box', 'gets his body to it'], ['Turn', 'turns back for it'], ['Run under', 'runs under it'], ['Hands', 'hands out for it']],
    [['Hang', 'it hangs: he gets there'], ['Away', 'it goes away from him'], ['Pace', 'it beats him to the grass'], ['Spin', 'it comes off his hands']]),
  eyes: mk('The cover reading the passer\'s eyes', 'passing', 'reading',
    [['Stare', 'stares one way to throw the other: he is looked off'], ['Pump', 'a pump fake: he bites'], ['Quick', 'out before he can read it'], ['Look off', 'eyes, shoulders, then the throw']],
    [['Sit', 'sits in his area and sees it'], ['Flip', 'turns on it'], ['Break', 'breaks on it as it leaves'], ['Read', 'reads the eyes and jumps it']]),
  pick: mk('A ball off the receiver toward the cover: the receiver going back for it, the defender playing it', 'catching', 'defending',
    [['Fight', 'fights back for it: his'], ['Reach', 'reaches across him'], ['Come back', 'comes back to it first'], ['Hands', 'gets his hands on it']],
    [['Box out', 'knocks it away'], ['Undercut', 'steps in front'], ['Beat him', 'gets to it first: knocked down'], ['Pick', 'catches it: intercepted']]),
  place: mk('The throw: the passer\'s placement against the cover who can get to where it is going', 'passing', 'defending',
    [['Fastball', 'drilled in on a line, at the body'], ['Touch', 'over the top, to his inside'], ['Lead', 'out in front, in stride'], ['Back shoulder', 'to the side away from the cover']],
    [['Break up', 'gets a hand to it'], ['Turn', 'turns and plays it'], ['Close', 'closes on it'], ['Read', 'read where it was going: off the man, to him']], 1,
    { ...BASIC, spd: 'EECC', tec: 'EECC' }), // (balanced: a ball led out in front or to a shoulder is there to be read or closed on, either way)
  // GM-28f the throw off moving feet (the owner, 30-31 December: on the move he can't set his feet, so the outcomes go
  // less his way): the same plays and counters as place, but the fastball and the touch can't be put there off moving
  // feet (their wins are escapes) and the lead and the back shoulder are read once more (an escape becomes a counter)
  placeMove: mk('The throw on the move: the passer\'s placement, his feet not set (his passing and running together), against the cover who can get to where it is going', 'throwOnRun', 'defending',
    [['Fastball', 'drilled in on a line, at the body'], ['Touch', 'over the top, to his inside'], ['Lead', 'out in front, in stride'], ['Back shoulder', 'to the side away from the cover']],
    [['Break up', 'gets a hand to it'], ['Turn', 'turns and plays it'], ['Close', 'closes on it'], ['Read', 'read where it was going: off the man, to him']], 1,
    { pow: 'ECEE', agi: 'CEEE', spd: 'ECCC', tec: 'ECCC' }),
  // RD-1 the passer reading a route against the picture round it (a prop): the route, the men near where the ball would
  // meet it and what they are doing. Its number how hard that picture is to read: one man on it by his position against
  // the route, two harder. Read, he sees it as it is; unsure, a beat more; turned round, he sees it the other way
  pread: mk('The passer reading a route against what is round it (against the situation)', 'reading', 'reading',
    [['Key', 'reads the leverage'], ['Scan', 'takes it all in'], ['Snap', 'reads it at once'], ['Progress', 'reads it in its turn']],
    [['Crowded', 'bodies round it'], ['Shifting', 'it changes as he looks'], ['Closing', 'a man coming on it'], ['Masked', 'the cover hides it']]),
  // RD-6 a man in coverage reading the passer (against the situation): its number how little the passer gives away (eyes
  // on another man, not set) or how much (staring at this one, set to throw). Read, he has the route's timing: he sits
  // on it, breaks as the ball leaves; turned round, he bites the wrong way; nothing in it, he goes back to his man
  dread: mk('A man in coverage reading the passer (against the situation)', 'reading', 'reading',
    [['Eyes', 'reads his eyes'], ['Feet', 'reads his feet set'], ['Shoulders', 'reads his shoulders turn'], ['Pattern', 'knows the route by its stem']],
    [['Look off', 'eyes elsewhere'], ['Pump', 'a fake in it'], ['Quick', 'out before he can read it'], ['Disguised', 'nothing to read']]),
  // RD-5 a receiver done with his route reading for room (against the situation): its number how crowded it is round
  // him. Read, he finds the best room in the passer's sight; nothing in it, he keeps where he is; turned round, he
  // drifts into the next best
  space: mk('A receiver done with his route finding room (against the situation)', 'running', 'reading',
    [['Settle', 'sits down in the hole'], ['Slide', 'slides away from the man'], ['Break off', 'breaks into the open'], ['Work back', 'works back to the passer']],
    [['Crowded', 'bodies round him'], ['Closing', 'a man coming at him'], ['Moving', 'the cover moves with him'], ['Blind', 'out of the passer\'s look']]),
  // OS-13 the front offices' (the off-season: js/sport/gridyear.js): a team's office against a man it reads, the turn
  // the league has taken, another office, a man's asking. Won, it has what it went for; escaped, part of it; countered,
  // it is turned round (a misread, a plan kept another year, no deal, paying over)
  scout: mk('A front office reading a man (against how hard he is to read)', 'scouting', 'reading',
    [['Workout', 'puts him through it: what his body does'], ['Interview', 'learns the man'], ['Film', 'studies his tape'], ['Background', 'checks everything round him']],
    [['Raw', 'his tools hide what he is'], ['Guarded', 'he gives nothing away'], ['Small sample', 'too little of him to see'], ['Scheme', 'his system made him look better or worse than he is']]),
  plan: mk('A front office re-reading its plan (against how far the league has turned)', 'planning', 'reading',
    [['Overhaul', 'tears it up and starts again'], ['Pivot', 'turns to the new picture'], ['Quick read', 'acts on this season'], ['Long view', 'weighs it against the seasons before']],
    [['Sunk cost', 'what it built pulls it back'], ['Mixed signals', 'the season says two things'], ['Too soon', 'one season is not a trend'], ['Noise', 'luck in the numbers']]),
  deal: mk('Two front offices at a trade (dealing against dealing)', 'dealing', 'dealing',
    [['Push', 'presses for more'], ['Sweeten', 'adds a little to close it'], ['Deadline', 'forces it now'], ['Leverage', 'uses what the other needs']],
    [['Hold firm', 'will not move'], ['Walk away', 'takes it elsewhere'], ['Stall', 'lets the clock run'], ['Counter', 'asks for more back']]),
  terms: mk('A front office and a man at his contract (against his asking)', 'dealing', 'dealing',
    [['Hard line', 'one offer: take it'], ['Incentives', 'pays for what he does'], ['Quick', 'done before the others call'], ['Structure', 'built to fit the cap']],
    [['Holdout', 'will not sign'], ['Shop it', 'other teams call'], ['Market', 'knows what the others got'], ['Agent', 'his man knows the cap too']]),
  read: mk('The passer reading a route against its cover', 'reading', 'defending',
    [['Key', 'reads the cover\'s leverage'], ['Scan', 'works the field'], ['Snap', 'reads it at once'], ['Progress', 'through his reads in order']],
    [['Disguise', 'shows one thing, plays another: he is fooled'], ['Rotate', 'rotates late'], ['Bait', 'baits the throw'], ['Mask', 'hides it, he is unsure']]),
  // (the matchups that were odds before: each now his plays against the other's)
  slip: mk('An elusive man going round the man in his way (a block, a tackler) rather than through him (two phases: round him only if he wins both)', 'carrying', 'tackling',
    [['Jump cut', 'jumps out of his reach'], ['Juke', 'one way, then the other'], ['Bounce', 'bounces outside him'], ['Dip', 'dips under him']],
    [['Square', 'squares him up: he has to go through'], ['Shuffle', 'shuffles with him'], ['Angle', 'takes the angle away'], ['Breakdown', 'breaks down and waits']], 2),
  contest: mk('Strength at contact: who holds on (the catch through the hit, the ball through the sack, the wrap)', 'catching', 'defending',
    [['Grip', 'holds on'], ['Twist', 'twists it free of him'], ['Pull', 'pulls through'], ['Secure', 'keeps it tight']],
    [['Rip', 'rips it loose'], ['Pry', 'pries it out'], ['Punch', 'punches it out'], ['Peel', 'peels a finger off it']]),
  tip: mk('A hand up at the line: the rusher in front of the passer against the throw (two phases: tipped only if he wins both)', 'defending', 'passing',
    [['Jump', 'jumps into the lane'], ['Arms up', 'gets his arms up'], ['Read', 'reads the release'], ['Bat', 'times the bat']],
    [['Throw over', 'throws over him'], ['Slide', 'slides to a new lane'], ['Quick', 'out before he is up'], ['Arm angle', 'drops his arm round him']], 2),
  grab: mk('A man beaten reaching back to hold (a lineman on his rusher, a cover on his receiver): the foul is only called if an official sees it', 'blocking', 'defending',
    [['Grab', 'gets a fist of jersey: holds him up'], ['Hook', 'hooks his arm'], ['Lunge', 'lunges and catches him'], ['Hide', 'holds where no one sees it']],
    [['Swat', 'swats the hands off: free'], ['Spin', 'spins out of it'], ['Run on', 'runs out of it'], ['Sell', 'sells it to the official']], 2), // (two phases: a hold that sticks long enough to be one)
  secure: mk('The ball in the hit: the man with it against the hit or the strip (three phases: he has to lose all three to put it on the ground)', 'tackling', 'carrying',
    [['Punch', 'punches at the ball'], ['Rip', 'rips at it'], ['Hit', 'hits it as he goes down'], ['Peel', 'peels it out']],
    [['Tuck', 'tucks it high and tight'], ['Two hands', 'covers it with both'], ['Fall on it', 'falls on it'], ['High', 'holds it high and away']], 3),
  hurt: mk('A hard hit and who comes off worse (four phases: a man is hurt only when he loses all four)', 'tackling', 'carrying',
    [['Crack', 'a big hit square on'], ['Twist', 'a twist as he goes down'], ['Collide', 'full speed into him'], ['Landing', 'lands on him']],
    [['Brace', 'braced for it'], ['Roll', 'rolls with it'], ['Ride', 'rides it out'], ['Fall right', 'falls the right way']], 4),
  // PI-1 the check after a blow to the head: three phases (lost all three, a concussion: out for weeks)
  concussion: mk('The trainers\' check after a blow to the head (three phases: a concussion only when he loses all three)', 'tackling', 'carrying',
    [['Crack', 'a big hit square on'], ['Whiplash', 'the head snapped back'], ['Ground', 'the head hits the ground'], ['Second', 'a second blow on the first']],
    [['Clear', 'clear-eyed'], ['Steady', 'steady on his feet'], ['Answers', 'answers every question'], ['Shake it', 'shakes it off']], 3),
  kick: mk('A kick (a kickoff, a punt, a field goal) against what it has to beat: the distance, the rush, the wind', 'kicking', 'kicking',
    [['Boom', 'all leg: as far as it goes'], ['Hook', 'curls it where he wants it'], ['Line drive', 'low and fast'], ['Placement', 'exactly where he aimed']],
    [['Short', 'comes up short'], ['Wide', 'drifts wide'], ['Out', 'carries out of bounds'], ['Hangs', 'hangs and dies']]),
  catchKick: mk('A returner under a punt: the hang and the spin against his hands (three phases: a muff only when he loses all three)', 'kicking', 'catching',
    [['Hang', 'hangs up there forever'], ['Knuckle', 'knuckles as it comes down'], ['Spiral', 'a tight spiral that turns over'], ['Spin', 'spinning away from him']],
    [['Basket', 'basket catch, body behind it'], ['Hands', 'snatches it'], ['Step up', 'steps up to it early'], ['Watch it in', 'watches it all the way in']], 3),
  // (catching, docs/GRIDIRON-LEVERAGE-PROPOSAL.md: a catch nobody contests was made without a matchup, so a man's hands
  // never counted on it. The receiver's hands against the ball as it comes, a thing whose number is how hard a catch it
  // is (how far he has to reach for it, a man on his back), one roll: dropped when the ball beats him (two rolls, as the
  // returner's, dropped 0.4% of throws, so few that hands hardly counted). The basic pattern: the better hands get out of
  // the ball's counter (MX-9, MX-13))
  hands: mk('A catch: the receiver\'s hands against the ball as it comes (dropped when the ball beats him)', 'catching', 'passing',
    [['Body', 'takes it into his body'], ['Snatch', 'snatches it out of the air'], ['Late hands', 'hands up late, as it arrives'], ['Look it in', 'watches it all the way in']],
    [['Fastball', 'comes in hot, off his chest'], ['Behind him', 'thrown behind him: he has to turn for it'], ['Off his reach', 'at the end of his reach'], ['Wobble', 'a wobbler, turning as it comes']], 1),
  cadence: mk('The snap count: the passer\'s cadence against a lineman across from him (five phases: early only if he loses all five)', 'passing', 'reading',
    [['Hard count', 'a sudden bark: he jumps'], ['Stutter', 'a broken rhythm'], ['Quick', 'the ball out on the first sound'], ['Rhythm', 'the same every time, then not']],
    [['Ball', 'watches the ball, not the man'], ['Patience', 'sits on it'], ['Get-off', 'a perfect jump at the snap'], ['Tell', 'reads the center\'s tell']], 5),
  blockKick: mk('A rusher getting a hand on a kick (three phases: blocked only when the kicker loses all three)', 'defending', 'kicking',
    [['Push', 'drives his man back into the kick\'s path'], ['Swim', 'swims through the gap'], ['Edge', 'comes off the edge'], ['Time it', 'times the snap']], /* (KP-3 no leaping over the line since 2017: the power play is the push) */
    [['Get it up', 'gets it up quickly'], ['Angle', 'kicks round him'], ['Quick', 'out before he is there'], ['Trajectory', 'gets it over him']], 3),
  // KP-4 the long snap: snapping is in the passing family (the owner, 24 December): the snapper's passing against the
  // snap itself, its distance (a centre an ordinary passer at it, a long snapper a good one)
  snap: mk('The long snap: the snapper\'s passing against the snap (its distance)', 'passing', 'passing',
    [['Rocket', 'all arm, there at once'], ['Lead', 'led to his kicking side'], ['Zip', 'fast and flat'], ['Spiral', 'a tight spiral to the hip']],
    [['High', 'sails over his hands'], ['Wide', 'off to the side'], ['Low', 'in the dirt'], ['Wobble', 'a wobbler, hard to take']]),
  // KP-9 the returner reading a kick in the air (MX-5): his reading against the hang and the spin
  kickRead: mk('A returner reading a kick in the air: his reading against its hang and spin', 'reading', 'kicking',
    [['Square up', 'square under it early'], ['Drift', 'drifts with it'], ['Get under', 'gets there and waits'], ['Track', 'tracks it all the way']],
    [['Hangs', 'comes down short of him'], ['Fades', 'fades off to the side'], ['Carries', 'carries over his head'], ['Knuckles', 'knuckles off its line']]),
  // KP-11 a kicked ball on the grass (the owner, 24 December): the punter against the ball sets its spin, then each
  // bounce is the spin against the ground, generally a bad bounce for whoever wants it to behave, but it varies
  bounce: mk('A ball\'s bounce: its spin against the ground (generally the ground wins)', 'kicking', 'field',
    [['Check', 'the back spin bites'], ['Kick', 'hops the way the spin leans'], ['Run', 'skips on'], ['Sit', 'dies where it lands']],
    [['Pop', 'pops straight up'], ['Squirt', 'squirts off sideways'], ['Skid', 'skids on fast'], ['Back', 'kicks back the other way']]),
  fieldGoal: mk('A field goal or an extra point: the kicker against the kick (its distance, the snap, the hold)', 'kicking', 'kicking',
    [['Leg', 'plenty of leg'], ['Draw', 'a little draw onto the posts'], ['Through', 'through it fast'], ['Line', 'straight down the middle']],
    [['Short', 'falls short'], ['Hook', 'hooks wide'], ['Push', 'pushes wide'], ['Doinks', 'off the upright']]),
  // GK-13 the play call: the offence's play (its call trait, content/gridplaybook.js) against what the down says the
  // defence will do (the situation is the roller: content/gridplaybook.js downSays). Countered, the caller does not
  // like it: he flips it or calls the next on his list (GK-14)
  call: mk('The play call: the offence\'s play against what the down says the defence will do', 'calling', 'calling',
    [['Downhill', 'a run straight at them: power, the dive, the iso'], ['Misdirection', 'the counter, the trap, the draw, the screen, play action'], ['Perimeter', 'the edge and the deep ball: the sweep, the toss, the verticals'], ['Timing', 'the quick game: the ball out on rhythm']],
    [['Load the box', 'eight up against the run'], ['Stay home', 'everyone his gap and his area, eyes on his key'], ['Keep a lid', 'contain the edge, nothing over the top'], ['Press and pressure', 'jam the routes, bring a rusher']], 1,
    { pow: 'CELE', agi: 'LCEE', spd: 'EECL', tec: 'LEEC' }),
  // GK-15 a choice made by the field rather than a man (the side a play goes to): the wide side of the field against the
  // boundary; the wider it is, the more the wide side wins
  side: mk('Which way the play goes: the field side against the boundary', 'field', 'field',
    [['Room', 'the wide side: room to run'], ['Numbers', 'the side with fewer of them'], ['Leverage', 'away from where they slant'], ['Strength', 'to the strength of the formation']],
    [['Boundary', 'the short side, the sideline as a blocker'], ['Back side', 'the cutback'], ['Tight', 'into the boundary'], ['Weak side', 'away from the strength']]),
  // GK-16 going faster: an offence not moving the ball (its need, by its aggression) against staying in the huddle
  tempo: mk('Going no huddle for a drive: what the offence needs against keeping the huddle', 'calling', 'calling',
    [['Push the pace', 'line up fast, snap it before they can sub'], ['Keep them guessing', 'snap on the first sound'], ['Wear them out', 'tire their rush'], ['Rhythm', 'get the passer into a rhythm']],
    [['Settle in', 'huddle, get the right men on'], ['Take a breath', 'slow it down'], ['Talk it over', 'the call in the huddle'], ['Stay patient', 'the plan as it was']]),
  // GR-10 a late shot on the passer: the rusher who got there after the ball was gone, his hit against the passer
  // braced for it (an undisciplined man only)
  lateHit: mk('A late hit on the passer: the rusher who got there after the throw, against the passer braced for it', 'defending', 'passing',
    [['Drive through', 'carries on through him'], ['Shove', 'a shove after the throw'], ['Launch', 'leaves his feet into him'], ['High', 'up high, at the helmet']],
    [['Brace', 'braced, he takes it'], ['Step away', 'steps out of it'], ['Ride', 'rides it to the ground'], ['Protect', 'arms up, protected']]),
  // GR-10 interference: a cover playing the man and not the ball, against the receiver selling it
  interfere: mk('Interference: a cover beaten at the catch playing the man, against the receiver', 'defending', 'catching',
    [['Arm bar', 'an arm across him'], ['Hook', 'hooks his arm'], ['Early', 'into him before the ball'], ['Face guard', 'never looks for the ball']],
    [['Through it', 'plays through it'], ['Sell', 'sells it to the official'], ['Separate', 'gets away from it'], ['Hands', 'gets his hands up anyway']]),
};// (MX-24 the tackle's progression: the hit, then the runner wrapped up and still going)
GRID_MATCH.tackle.then = 'wrapped';

