// Every shot's intent (docs/BROADCAST-POLISH.md, A-11): what each camera and each graphic is for in the production, and
// what it must have in the picture to do it. A channel notes the shot it is drawing (shotNote: scr.note('shot', …), only
// heard while a probe listens), so a review sheet can caption every frame with its shot's purpose and a check can
// judge it against what is actually in the picture (tests/broadcast.mjs, tools/shot-review.mjs).
//
// targets: what the shot is framed on, any of 'ball' (the ball, the car, the runner: the thing in play), 'actor' (a
// player, a packer, a jockey, a driver, a coach), 'crowd' (the fans), 'set' (a graphic, a card, the desk, the
// studio: needs nothing in the picture but itself). A shot whose targets do not include 'set' must have one of its
// targets in the picture from its first moments to its last (A-2: no lead in or tail on an empty frame).
const G = (intent) => ({ intent, targets: ['set'] });
const P = (intent) => ({ intent, targets: ['ball', 'actor'] });
const A = (intent) => ({ intent, targets: ['actor'] });
const C = (intent) => ({ intent, targets: ['crowd', 'actor'] });
const COMMON = {
  ad: G('a commercial break: the sponsors, between halves, innings and quarters'),
  card: G('a full-screen card: the teams, the lineups, the score at a break or the result'),
  desk: G('the studio desk: the announcers with the score at half time and full time'),
  stinger: G('the station stinger: wipes the cut into and out of a replay'),
  fans: C('the fans close in the front row: the crowd\'s reaction at a stoppage'),
  ident: G('the station ident: opens a show'),
};
export const INTENTS = {
  globall: { ...COMMON,
    stadium: P('the main camera: follows the ball high on the halfway line, the play and its shape'),
    field: P('a low, long-lens camera on the ball and the feet round it: a highlight from another angle'),
    netcam: P('from behind the net: the ball into it (or past it) and the goalkeeper\'s dive'),
    'close:strike': P('the strike close up: the run-in, the plant, the swing and the ball off the boot'),
    'close:celebrate': A('the scorers celebrating, live: the goal\'s emotion'),
    'close:gutted': A('the side scored on: the goalkeeper or the defence, gutted'),
    'close:corner': P('the corner taker close: the ball placed and struck in'),
    'close:booking': A('the booking: the referee holding the card up at the man booked'),
    'close:flagged': A('offside: the assistant on the line, his flag up'),
    'close:whistled': A('a foul: the referee with his whistle, the man fouled down'),
    'close:restart': P('a restart close up: the goalkeeper putting the ball down, the thrower with it, the free kick\'s taker and the wall'),
    'close:duel': P('a tackle close up: the two players in contact, the ball between them'),
    'close:punt': P('the goalkeeper punting it up the field'),
    'close:save': P('the save again, close: the dive to the ball'),
    'close:foul': A('the foul again: who went down and who did it'),
    'close:punch': P('the goalkeeper punching a cross clear'),
    'close:blocked': P('the block again: the ball off the defender'),
    'close:tunnel': A('the walk-out: both sides out of the tunnel, the referee leading'),
    'close:anthem': A('the anthems: each side in line'),
    'close:sub': A('the substitution: the board, the player off and the one on'),
    endStand: C('half time: the end\'s fans behind the goal'),
    intro: A('the line-ups introduced, one by one'),
    formation: G('a side\'s formation: the eleven placed on a pitch graphic'),
    kickoff: P('the kickoff from the centre circle'),
    pens: P('the shootout: from behind the kicker, the goalkeeper on the line'),
    slowmo: P('the goal again, slowed, from a camera in the ground'),
    recap: P('back from a break: the goals so far again'),
    stats: G('the match\'s numbers with the announcers'),
    update: G('back from a break: the score, the time and what comes next'),
    final: A('full time: the winners together'),
  },
  dribblehoops: { ...COMMON,
    court: P('the main camera: centre court, high on the near side, following the ball'),
    bench: A('the bench: the five sat, the huddle at a timeout'),
    behind: A('the huddle from behind its bench'),
    coach: A('a coach at the sideline: the reaction to a call or a run'),
    mascot: A('the home mascot through a stoppage'),
    dance: A('the dance team on the floor at a break'),
    rafters: P('the arena from the rafters: the building at a break'),
    player: P('a replay following the player with the ball'),
    baseline: P('a replay from the baseline: the block or the charge at the rim'),
    floor: P('a replay from the floor to the side: the move to the rim'),
    stands: P('a replay on a long lens from the stands'),
    ball: P('a replay following the ball in its flight'),
    flight: P('a replay from behind the shooter, the ball off the hand to the rim'),
    basket: P('a replay over the backboard, down past the rim'),
    under: P('a replay from under the net'),
    intro: A('the introductions: the starters\' cards, the home side out of the dark'),
    final: A('the winners together and jumping'),
  },
  kickball: { ...COMMON,
    roll: P('the main camera: behind the roller, the roll and the kick'),
    field: P('the field: the ball in play, the fielders and the runners'),
    'close:base': P('a play at a base: the runner, the tag, the bag'),
    'close:catch': P('the catch close: the fielder and the ball into the hands'),
    'close:fence': P('at the fence: the ball over it or caught at the wall'),
    'close:getball': P('the fielder getting the ball back to the roller'),
    'close:home': P('the play at the plate'),
    'close:nextup': A('the next kicker up, walking to the plate'),
    'close:kickerWait': A('the kicker close in the wait before the roll: in the stance, rocking, the eyes out at the roller'),
    'close:rollerWait': A('the roller close in the wait before the roll: the ball in hand, rocking, looking in'),
    'close:trot': A('the kicker rounding a base on a dinger, celebrating their own way'),
    'close:roller': A('the roller on the strip after a dinger: watching it go, the head in the hands'),
    'close:fans': C('the kicking side\'s fans up, or the others jeering'),
    'close:bench': A('the kicking side\'s bench up off it through the trot'),
    'close:benchOther': A('the fielding side\'s bench, sat still, as the trot goes round'),
    change: A('a change of roller: the manager out, the new arm in'),
    dugout: A('a dugout: the side in it, the reaction'),
    booth: A('the announcers\' booth over the field (KB-5): briefly back from a break'),
    final: A('the winners: the jump, then the handshake line'),
  },
  gridiron: { ...COMMON,
    main: P('the main camera: high on the sideline, the snap and the play'),
    endzone: P('a replay from the end zone on a long lens'),
    low: P('the play\'s moment slowed, or an earlier one again, from the field\'s level on the sideline; between plays, the men at the spot from there'),
    coach: A('a play caller on the sideline'),
    qb: A('the quarterback close between plays: at the line over his shoulder from behind, the defence he reads in front of him; or walking back to his huddle'),
    starter: { intent: 'a starter introduced: his picture, number, name and place on the network\'s card', targets: ['set'] },
    huddle: A('a huddle: the side gathered before the snap'),
    crowd: C('the crowd at a stoppage'),
    bench: A('after a drive, the man who made it (or broke it) on his sideline: up with his team-mates or head down, his day so far'),
    kick: P('the kick: the holder, the kicker and the ball off the foot'),
    feet: { intent: 'a catch by the sideline or the end line again, slowed, tight on his feet: were they down in bounds? (framed on the feet: the ball and the heads are above it)', targets: ['set'] },
    toss: A('the coin toss at midfield'),
    tunnel: A('the run out of the tunnel'),
    locker: A('half time: the side walking into the locker room'),
    halftime: A('half time on the field: the fan\'s kick, the mascots\' race, the band'),
    final: A('the winners on the field, the coaches meeting'),
  },
};
// what a shot is for (sport, the name a channel notes) → { intent, targets } or null
export const intentOf = (sport, name) => INTENTS[sport]?.[name] ?? INTENTS[sport]?.[String(name).split(':')[0]] ?? COMMON[name] ?? null;
// a channel notes the shot it draws (only heard while a probe listens: scr.notes an array)
export const shotNote = (scr, name) => { if (scr.notes) scr.notes.push({ kind: 'shot', x: -1, y: -1, name }); };
// something a shot is framed on, noted for the review only (never numbered for the camera check's hiding, tools/cams.mjs):
// kind 'actor' | 'ball' | 'crowd'
export const seen = (scr, kind, x, y, o = {}) => { if (scr.notes) scr.notes.push({ kind, x: Math.round(x), y: Math.round(y), ...o }); };
