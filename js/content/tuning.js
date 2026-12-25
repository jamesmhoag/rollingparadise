import { GRID_MATCH } from './gridmatch.js';
import { KB_MATCH } from './kbmatch.js';
import { GL_MATCH } from './glmatch.js';
// The gameplay tuner: the numbers behind the game's systems (not any one trick or chip). Edit them in Build mode
// (Gameplay tuner) or here. Tables of things (drinks, wallets, jackets, sports, odds, chip tiers, floors) are edited
// in Build mode's tables; the tuner links to them.
export const TUNING = {
  // MX-21 every Grid Iron matchup's plays, counters and how they stand to each other (js/content/gridmatch.js)
  gridMatch: GRID_MATCH,
  // Kickball's matchups, the same way (js/content/kbmatch.js, docs/MATCHUPS.md "Kickball")
  kbMatch: KB_MATCH,
  glMatch: GL_MATCH,
  // what a bout is played for
  wager: {
    base: 1.5, // a table bout's wager multiplier
    boss: 3, // a High Roller's
    doubleDownMax: 6, // the most a Double Down can reach
    tiltWorthShare: 1, // Challenges pay (Cheats cost) this × their net multiplier × the opponent's worth, on a win
    // A table has a wager of its own (FLOORS[floor].wager, one per table): it is what you put up to sit down, and what the
    // multiplier pays on. What is left of your purse can go into your Stake, or stay in your purse (yours if you lose).
    minStake: 1, // the least you must still have for your Stake, on top of the wager, to sit down
    rematch: false, // a table can be played again after a loss
    bossNeedsWins: false, // the High Roller sits down only with Rollers who won their tables (off: played is enough)
    bossToClimb: false, // the stairs open only once the High Roller is beaten (off: once you have played them)
    bossAllIn: true, // at the High Roller everything you hold off the table is wagered
    bossMatch: 1, // ...and the High Roller matches it: a win pays the wager back plus this many times it (all-in only)
    forcedExit: true, // with no game left on the floor that you can afford, the House shows you the door
  },
  // The Pit, between the two positions: every chip a Roller loses (fees, bids, chips pushed off the front of a position)
  // stacks up on their side of it, a space for each of the five rows in each of `cols` columns. New chips go to the
  // front column (by the middle) first, on a row picked at random among those with room, then the column behind it.
  // The Pit is sunk into the table by its `balance`, so its stacks stand lower than the table's. Down the middle runs a
  // bottomless pit: once a side's spaces are full, anything more it loses (or anything pushed on through) falls
  // in and is gone for good (not restored by a win, not paid to the winner, out of reach of Gather and Steal).
  pit: {
    cols: 2, // columns of stacks on each Roller's side
    balance: 3, // the Pit's own Balance: how deep it is sunk below the felt; a stack in it holds this plus its Roller's Balance (a table can set its own: FLOORS[floor].pit)
    bottomless: true, // off: the Pit has no limit and nothing is ever lost for good
    big: 'spot', // a Big chip (or a big made chip) falling in: 'spot' takes one spot as it is; 'footprint' takes a 2×2 block of spots (one spot when no block has room); 'break' breaks into its worth in basic chips as it falls
  },
  // losing
  penalty: {
    interventionShare: 0.5, // the share of your wager an Intervention takes
    barLossPaysDrink: true, // losing a bar bout buys your opponent the drink
  },
  // the take after a table bout: the winner picks up to the loser's jacket's pockets of their things
  take: {
    pockets: 2, // pockets on a jacket that does not set its own
    chips: true, tricks: true, dice: true, // what can be taken: the loser's chips in the Pit, their tricks, their dice
    aiTricks: 1, aiDice: 1, aiChips: 1, // how much the House's Rollers want each when they take from you
  },
  // the shops (prices and stock floor by floor are in content/shops.js: Build mode's Shops section; coupons, punches
  // and memberships are on their cards: content/cards.js)
  shops: {
    shelfUp: 0.2, shelfDown: 0.25, // chance a shelf trick is one quality above / below the floor's
    packSize: 5, packFoil: 0.2, gemChance: 0.08, // foil packs: tricks in one, the chance each is foil, the chance of Gem Mint
  },
  // tipping the lounge band (the music buttons): a skip, a request from the setlist, a swap to 8-bit chips and back,
  // and stopping or starting them
  // `favorite`: what hearting a tune costs (0: free); taking a heart off is always free
  band: { skip: 2, request: 2, swap: 5, stop: 10, start: 10, favorite: 0 },
  // which floors each room appears on
  rooms: { smith: [1, 2, 3, 4], dice: [1, 2, 3, 4], trader: [1, 2, 3, 4], exchange: [1, 2, 3, 4], lounge: [1, 2, 3, 4], book: [1, 2, 3, 4], search: [1, 2, 3, 4] },
  // the tables' size
  tables: {
    barCols: 3, // a bar bout's columns (a standard table's are the Position size's)
    barChallengerWorth: 14, // the Barfly's chips: this × the floor's largest chip
  },
  // drinks at the table
  drinks: {
    sipsPerRound: 1, // sips a Roller may take each Drink phase
    sipTurns: 1, // turns one sip's effect lasts
  },
  // how long the chips the table makes stay: 'paid' (until a fee takes it), 'turn' (gone at the end of the turn) or
  // 'match' (stays to the end of the match: fees pass it by and it cannot be bid). Whatever it is set to, a chip with a
  // value counts toward Worth and is counted back at the end of the match. Chips made in the chip maker set their own.
  chipLife: {
    opp: 'paid', // Opportunity chips (unused bids, Lucky, Scrounge)
    bounty: 'paid', // Bounty chips a creature drops when it is driven off
    block: 'paid', // Block chips
    counter: 'paid', // Counter chips
  },
  // Focus: what holding a chip in every row (lane) of the Stake or the Bet earns. T1 focus, a chip in every row in any
  // columns: +t1 to all three Cs. T2 focus, every row held by one column: +t2 to all three TIPs and the Cs (counted once
  // with T1's, not on top of it). Both zones at T1: +both more to the primary C; both at T2: +both more to the primary
  // TIP too. Each group is capped at capTop for the primary and capOther for the other two: +2 / +1 / +1.
  occupancy: { t1: 1, t2: 1, both: 1, capTop: 2, capOther: 1 },
  // the Sports Book
  // athlete cards (docs/ATHLETE-CARDS.md): Athlete Packs at the Sports Book, for collecting
  athletes: {
    packPrice: [15, 30, 60, 120], // an Athlete Pack's price on each floor
    perPack: 5, // cards in a pack
  },
  book: {
    vigLo: 0.04, // the House's margin on a game between two it knows well (long records, a steady season): every bet priced as if its chance were this much more (docs/BOOK.md, BK-3)
    vigHi: 0.1, // … on one it barely knows (new sides, thin records)
    vigFieldLo: 0.08, // the margin on a race (a field of fieldAt or more) of runners it knows well
    vigFieldHi: 0.14, // … of runners it barely knows
    fieldAt: 8, // a field this big or bigger is priced as a race
    knowAt: 10, // games of history (the thinner side's lifetime record, a race field's average starts) that take the margin halfway from Hi to Lo
    swingVig: 0.02, // more margin when form and streaks pull hard (a side on a run, or in a slump)
    thinVig: 0.01, // more margin when a side's key player has played fewer than 3 games this season
    shade: 0.5, // a chance the House sampled (played out a few hundred times) is priced this many standard errors shorter again, so a lucky sample never pays more than fair
    bandLo: 0.25, // the shortest chance a two-sided game prices a side at (BK-2, parity)
    bandHi: 0.75, // the longest
    minStake: 10, // the least stake on a floor: this × the floor's number squared
    screens: [5, 5, 5, 5], // TVs on the Book's wall, floor by floor (each a game; as many as the sports on that floor allow)
    maxBets: 3, // most bets on one game on a ticket (a plain ticket's bets, or a parlay's legs on that game)
    homePts: 1.5, // BK-25 Grid Iron's line: the points the House gives the home side in its guess
    homeEdge: 0.03, // HA-2: what home field adds to the home side's price in a team game (Kickball, Globall, DribbleHoops)
    parlayVig: 0.05, // BK-9: each leg of a parlay after the first takes this much off its price before the prices are multiplied
    propTell: true, // BK-18: the props on a game's board are picked by how the game goes (it is played from its seed already): of each three, propTrue come true
    propTrue: 2, // BK-18: how many of each three props shown come true over their line (the rest do not): 2, two truths and a lie
    cutWait: 20, // WV-4: a set with a new ticket finishes the segment on screen before cutting to the match, waiting at most this many seconds
  },
  // the Sports Book's TVs: which floors each sport's game is on (the Book draws its games from these)
  bookTvs: { packing: [1, 2, 3, 4], fastcar: [1, 2, 3, 4], globall: [1, 2, 3, 4], kickball: [1, 2, 3, 4], gridiron: [1, 2, 3, 4], dribblehoops: [1, 2, 3, 4], beast: [1, 2, 3, 4] },
  // Prize Packing on the Sports Book's TV (docs/SPORTS-TV.md; the rules are in sport/packing.js)
  packing: {
    bouts: 5, // bouts on the Book's fight card, a weight class each, the heaviest first (the main event; PP-14)
    tournaments: 4, // LG-1 tournaments in a season (each a round robin, then an eight-packer double-elimination ladder in every class)
    offStages: 10, // LG-1 stages of offseason after them (a stage: a floor of a day), with no bouts
    rounds: 3, // rounds in a match
    shoots: 20, // shoots in a round
    roundClock: 120, // the clock at the start of a round, in seconds (each shoot takes roundClock ÷ shoots)
    // SC-1 folkstyle scoring
    ptsTakedown: 3, // control from neutral: a grab landed, or a grab countered from neutral
    ptsEscape: 1, // out from under to neutral: the escaper's
    ptsReversal: 2, // from underneath to on top: a counter from a grip or a hold
    nearFall: [0, 0, 2, 3, 4], // SC-1 near fall by seconds the back is held to the mat (2, 3 or 4): a pin hold going on
    stalling: [0, 1, 1, 2], // SC-2 fleeing the mat (out of the ring): a warning, then these to the other; the next time disqualified
    techLead: 15, // SC-3 technical fall: a lead this big ends the match
    majorAt: 8, // SC-3 a major decision: won on points by at least this much
    svShoots: 10, // SC-3 sudden victory: shoots in each overtime period (first to score wins)
    svPeriods: 4, // … overtime periods before it goes on criteria
    circleMax: 5, // SC-2 exchanges of circling before the one giving more ground is called for it and the other goes
    // PA-4, FT-1, CH-1 the packers on the day (choices and bodies, never the result)
    scoutLean: 1.6, // CH-1 how much a packer leans to an element where they are stronger than the other
    fatigueUnit: 0.03, // FT-2 one unit of fatigue (0 fresh … 1 spent): what each kind of play adds or takes off
    fatigueBite: 0.25, // PA-4 how much of a stat a spent packer loses
    recover: 0.4, // FT-1 share of fatigue back between periods
    momentumFade: 0.8, // PA-4 momentum kept from one exchange to the next
    seasonLean: 0.15, // BW-2 how far the price leans to the better record this season, at most (a price only)
    seasonScale: 6, // BW-2 the record gap (wins less losses) that leans it three quarters of that way
    ringEdge: 60, // the ring's edge, px from the mat's middle (its ellipse is 58 to 62 across): a packer's body past it is out
    retreat: 9, // how far an escaper backs off (and the aggressor closes the gap), px, plus more the fresher and hotter the aggressor
    holdMin: 1.2, // shortest wriggle before a shoot resolves, in seconds
    holdMax: 4.8, // longest
    quick: 0.25, // share of shoots decided fast (well under the shortest wriggle)
    pace: 1, // playback speed of the broadcast
    // the bets the Book takes on a match, besides the plain win
    betFinish: false, // to win by a finish (a pin or a submission). Off: the bet on a packer is to win, with the match's and the packers' stats on top (a parlay)
    betProps: true, // props: how many of a stat, the game's or a side's (T2) and a player's (T3), over or under a line (docs/BOOK.md BK-12)
    betSpread: false, // the spread on points: the favourite to win by more than the line, the underdog to lose by less (docs/BOOK.md BK-10)
    betRound: false, // to win by a finish in a named round
  },
  // FastCar on the Sports Book's TV (docs/FASTCAR.md; the rules are in sport/fastcar.js, the track in sport/track.js)
  fastcar: {
    laps: 100, // laps in a race
    reach: 3, // a car this many increments or fewer behind the car ahead (in its lane or the next) must attack it (more at speed: it is a gap in time)
    chaseGap: 40, // a car with the car ahead further than reach but within this many increments chases it: it drives more aggressively to close the gap
    chaseAggr: 0.1, // how much more aggressive a chasing car drives (0 … 1)
    chasePush: 0.1, // and how much more of its grip it uses (a share): quicker through the corners, harder on its tyres
    leadCalm: 0.25, // how much less aggressive the leader drives with nobody within half the chase gap behind it
    leadSave: 0.08, // the share of fuel and tyre the leader saves driving within itself: to make a stop fewer
    lateAggr: 0.3, // how much more aggressive every driver but the leader gets by the end of the race (rising with the square of the distance run)
    attackGap: 10, // beats a driver of middling aggression takes to set up its next attack (it sits in the draft between them)
    aggrEdge: 0.04, // the read leans to the more aggressive of attacker and defender: this chance per point of aggression between them
    aggrGap: 0.6, // how far an aggressive driver shortens that (and a cautious one lengthens it): at most this share either way
    readEdge: 0.45, // extra chance a defender reads the attack whatever the attacker picks (0: the guess alone)
    insideLean: 2.5, // how much attackers and defenders lean to the inside before a corner
    draftLean: 1.5, // … to the draft on a straight
    tow: 1, // the slipstream: extra cells a beat on a straight for a car close behind another in its lane (only up to reach)
    towReach: 8, // … close: within this many increments
    cornerPush: 0.02, // corner speed an aggressive driver gains by pushing (a cautious one gives up as much): at most this share
    topSpeed: 3.5, // cells a beat flat out on a straight (corners as the grip allows: about 1.4 on the inside of a hairpin, 2.2 on a good line)
    accel: 0.8, // speed a car gains a beat, accelerating out of a corner
    brake: 1.2, // speed a car sheds a beat, braking into a corner (it brakes from as far out as this needs)
    brakeAggr: 0.05, // an aggressive driver brakes later and harder (a cautious one earlier and gentler): at most this share
    accelAggr: 0.03, // an aggressive driver gets on the power sooner: at most this share more acceleration
    brakeWear: 0.6, // tyre wear for each cell a beat shed braking, at middling aggression (0 at none, double at full)
    grip: 1.4, // the tyres' grip: the most sideways load (speed² × how sharply the car's path bends) they hold. Round a lane of radius r a car can go √(grip × r)
    loadWear: 0.4, // tyre wear from loading the tyres up round a bend: at the limit of grip, this share more than rolling (falling off with the square of the load)
    slideWear: 2, // tyre wear when a car goes in too fast for its path and slides wide (in hundredths of a lap)
    lineReach: 6, // how far before and after a corner a driver's line starts and ends (out-in-out), in increments
    lineWide: 3, // lanes out from the inside a car swings to before a corner (the wide entry of out-in-out)
    fade: 0.5, // past this share of a set's life gone, tyres start losing corner speed
    fadeMin: 0.7, // … down to this share of it at the end of their life
    fuelLaps: 25, // laps on a full tank
    tyreLaps: 25, // laps on a set of tyres, driven clean
    tyreFight: 0.015, // laps of tyre wear for each inside or outside attack or cover, on new tyres
    wearGrowth: 3, // … more as the tyres age: this much more again on a set at the end of its life
    pitWindow: 3, // laps of fuel or tyres left when a car starts thinking about pitting
    pitEager: 0.45, // the most likely a car is to come in at a chance to, short of the last one it has (most run on past the pits once or twice)
    pitSpeed: 1.5, // the pit lane's speed limit, cells a beat: cars slow to it on the road in and keep to it down the pit lane and out
    crewMin: 5, // fewest beats the crew takes over a stop
    crewMax: 7, // most
    crewSpent: 3, // beats more for a car come in out of fuel or on worn-out tyres
    crashBase: 0.00002, // chance a fight goes wrong, at middling aggression on new tyres, before the factors
    crashAggr: 2, // … the attacker's aggression (against middling) to this power: a driver pushing hard far more often
    crashWear: 4, // … more on worn tyres (with the square of the wear: a car running long before a stop it needs)
    crashAbreast: 0.6, // … more for each car abreast beyond two
    crashHard: 2, // … times this in a hard corner
    crashSoft: 1.3, // … times this in a soft corner
    crashNarrow: 1.5, // … times this where the road narrows
    collect: 0.35, // chance the car right behind a crash in its lane is collected (half that beside it; less for a cautious driver)
    contactCrash: 0.25, // chance two cars that touch in one lane (the one behind running into the one ahead) crash
    crashFlip: 0.18, // chance the car that starts a crash at speed goes over (the rest: a wheel off, into the wall, a spin)
    slideDecel: 0.78, // a wreck keeps this share of its speed each beat as it slides
    slideAcross: 0.35, // … and goes this share of the way across to where it comes to rest each beat
    cautionLaps: 2, // laps under the caution after a crash (the leader's): a lap round to the wreck, and one more
    cautionPace: 1.4, // cells a beat behind the pace car under caution (the rest close up to it, a length apart)
    coolPace: 1.6, // cells a beat a car cruises round after its chequered flag
    clearLap: 0.4, // a wreck is cleared away as the leader comes round to it, at least this many laps after the crash
    lapSecs: 33.5, // screen seconds 100 increments take at pace 1, at two cells a beat (a lap takes its own length's share)
    raceLap: 33.5, // race seconds 100 increments stand for (the gaps on screen): the same as the screen's, so a gap is real time
    qualiLapSecs: 30, // screen seconds a qualifying lap takes
    qualiBase: 29, // race seconds of a pole-winning qualifying lap, about
    qualiSpread: 0.8, // seconds between the quickest and slowest qualifier, about
    gridLean: 0.05, // how far the odds lean to each place nearer the front of the grid (measured: P1 wins about 3 times as often as P24, docs/BOOK.md BK-1)
    formLean: 0, // … to each point of form (0: form is in the grid already, through qualifying; the race itself does not know it)
    trueOdds: 1, // how much the odds really say who finishes where: 0 every driver even whatever the price, 1 just as priced
    scriptEdge: 0.1, // how hard a race is steered to the drawn finish of the driver bet on (raised each try until it agrees)
    pace: 1, // playback speed of the broadcast
    breakEvery: 300, // seconds of the race between commercial breaks (at pace 1)
    deskEvery: 210, // seconds between visits to the Paradise Sports desk
    deskSecs: 24, // about how long each desk visit lasts
    cutLead: 1.5, // seconds before a pass or a lead change the director cuts to it (0: after it has happened)
    cutMax: 7, // the longest an action shot is held on its car, in seconds, before going back to the lead pack
    photoGap: 1, // a photo finish is shown when second crosses the line within this many increments of the winner (a car is about one long)
    // the bets the Book takes on a race, besides the win: a finish in the top places
    betPodium: true, podium: 3, // a podium finish, and how many places it pays down to
    betTop: true, top: 10, // a finish in the winnings, and how many places that pays down to
  },
  // Beast Racing on the Sports Book's TV (docs/BEASTRACE.md; the rules are in sport/beastrace.js, the track in
  // sport/course.js, each kind of beast's own way of running in content/beasts.js)
  beast: {
    furlong: 80, // lengths in a furlong (80 in life)
    furlongs: 10, // furlongs in the longest heat (a mile and a quarter); the screen and the clock are set by it
    heatMin: 8, // fewest runners in a heat on the card
    heatMax: 20, // most runners in a heat on the card
    turnGround: 1.5, // lengths further round a turn for each path out from the middle (about as in life)
    rated: 3.8, // lengths a beat held back off the pace
    cruise: 4, // … at the beast's own pace
    sent: 4.25, // … sent on (for the lead, to hold a place, to go with a move)
    asked: 4.5, // … asked: the kick
    spent: 3.2, // … with the tank empty
    checked: 3, // … the beat a runner is checked (shut off, steadied or bumped)
    accel: 0.25, // pace a runner gains or sheds a beat, changing gear
    costRated: 0.55, // tank a beat, rated
    costCruise: 1, // … cruising
    costSent: 1.55, // … sent on
    costAsked: 2.15, // … asked
    reserve: 6, // tank a jockey keeps back past what cruising home needs, before sending a beast on
    tank: 225, // a full tank (the horse's; each kind's is set against it)
    cover: 0.22, // share of the tank's cost saved covered up behind another runner
    duel: 0.35, // share more that two fighting it out each spend: both sent on within a length and a half, or both asked head and head
    pathCost: 1, // tank a change of path costs
    reach: 2.5, // a runner this many lengths or fewer behind another in its path is in reach of it
    moveGap: 5, // beats a jockey of middling nerve takes to set up the next move
    nerveGap: 0.25, // how far nerve shortens that (and the lack of it lengthens it): at most this share either way
    nerveEdge: 0.02, // the read leans to the jockey with more nerve: this chance per point of nerve between them
    readEdge: 0.15, // extra chance the defender reads the move whatever the mover picks (0: the guess alone)
    railLean: 2, // how much movers and defenders lean to the rail into and round a turn
    railRead: 0.12, // extra chance a move up the rail is read (the move a defender most expects)
    shutCost: 3, // tank it costs a defender to shut a move off
    checkBeats: 2, // beats a checked runner takes to get back to its pace
    settle: 180, // lengths from the gate by which the field has taken its positions (into the clubhouse turn)
    askNoise: 0.12, // how far out a jockey's judgement of when to ask can be (a share of what is left)
    askNerve: 0, // how much sooner a jockey with full nerve asks than one with none (0: nerve changes how a race is ridden, not who wins it)
    daySpread: 0, // a roll of how a beast feels on the day, as a share of its pace either way (0: none: a race is decided by what happens in it, the breaks, the moves and the reads, not by a roll beforehand)
    breakSharp: 0.2, // chance of a sharp break (a length up), for the horse
    breakSlow: 0.17, // … of a slow one (a length down)
    breakStumble: 0.03, // … of a stumble (two down, and a beat getting going)
    tightSlack: 3, // a tight spot: every path taken but this many, among the runners round a move
    tightMin: 3, // … and never fewer paths taken than this
    bumpBase: 0.05, // chance a move or a defence in a tight spot is a bump, before the factors
    bumpTired: 1, // … more on a spent runner (in proportion to the tank gone)
    bumpTurn: 1.5, // … times this on a turn
    bumpLost: 3, // lengths a bump costs the runner bumped, as the stewards count it
    inquiryPlaces: 4, // the stewards look at a foul by a runner that finished in this many places
    photo: 0.3, // runners this many lengths apart or closer at the wire are a photo finish (a neck)
    fast: 0.6, // chance the going is fast
    good: 0.2, // … good
    muddy: 0.12, // … muddy (the rest: sloppy)
    offSlow: 0.002, // share of pace everyone on the ground loses for each step the going is off
    windy: 0.5, // chance the wind blows down a straight
    wind: 0.15, // share of the tank's cost a flier pays more into the wind (and saves with it behind)
    raceSecs: 150, // screen seconds a race run at the cruising pace takes, at pace 1
    clock: 124, // race seconds that race stands for on the clock (a usual Derby, a little quicker, reads about 2:02)
    pace: 1, // playback speed of the broadcast
    formPace: 0.0008, // share of pace a beast gains for each point of form (and loses for each point against)
    priceRaces: 80, // how many times the House runs each heat on the card to price it (more: truer prices, a slower Book)
    shade: 0.2, // how many of its sampling errors the House adds to a heat's price, against a lucky count (the Book's own is for every sport)
    cutLead: 1.5, // seconds before a move the director cuts away from the pan camera to it (0: as it happens)
    cutMax: 8, // the longest a cutaway from the pan camera is held, in seconds
    // the bets the Book takes on a race, besides the win
    betPlace: true, place: 2, // to place, and how many places that pays down to
    betShow: true, show: 3, // to show, and how many places that pays down to
  },
  // Globall on the Sports Book's TV (docs/GLOBALL.md; the rules are in sport/globall.js)
  globall: {
    // the matchup engine (docs/GLOBALL.md Stage 11, js/sport/glsim.js): how men get about (metres a second: vMin + vSpan ×
    // running speed, down a fifth as the legs go; seconds to reach it: accMax − accSpan × running power; a turn keeps 1 −
    // (the turn's share of a half turn) × (1 − agility) × turnCost of the pace, and costs turnSecs × that in a race;
    // reaction: react − reactSpan × reading speed; legs lost a second sprinting, over his engine)
    vMin: 6.0, vSpan: 3.2, accMax: 2.6, accSpan: 1.6, turnCost: 0.9, turnSecs: 0.6, react: 0.45, reactSpan: 0.3, sprintTire: 0.00012,
    // a man is on the ball carrier (marking him) when he is this near (metres) or can be on him this soon (seconds)
    markDist: 3, engage: 0.9,
    // a place's worth to the side on the ball (GE-15): how quickly it falls away with the distance from the goal (metres)
    danger: 12,
    // the man on the ball: his moment to decide (think − thinkSpan × reading speed, seconds), how far a man beaten has to
    // turn (seconds down: beaten − 0.4 × marking agility), how sure he must be of a pass's line (a margin of passRead
    // seconds counts as an even chance) and of a ball over the top (× loftSure)
    think: 0.7, thinkSpan: 0.45, beaten: 0.75, passRead: 0.3, loftSure: 0.85, passRoom: 1.2, // (passRoom: how little time on the ball a receiver can still take it in, seconds)
    // GE-21 patience: how much less a pass that goes nowhere is worth for each one before it in the move (the side wants it forward)
    patience: 0.0009,
    // the ball (metres, seconds): a pass along the grass struck at passV0 + passV0Span × passing power at most, to arrive
    // at passArrive, slowing at roll a second; a ball in the air over loftBase + its length / loftV
    passV0: 13, passV0Span: 11, passArrive: 5, roll: 1.6, loftBase: 0.9, loftV: 22,
    // the shot (GE-16): shooting from (metres from goal at most), how much a man makes of the goal he can see (× shotSee),
    // its pace (shotV0 + shotVSpan × shooting power; a header headV0 + headVSpan × heading power)
    shootFrom: 32, shotSee: 0.38, shotV0: 18, shotVSpan: 13, headV0: 9, headVSpan: 7,
    // the goalkeeper (GE-24): his standing reach (metres), how far his dive takes him (keepDive + keepDiveSpan × keeping
    // power), how fast across (keepV + keepVSpan × keeping agility, metres a second), how soon he moves (keepReact − 0.1 ×
    // keeping speed), and the moment the ball takes from his line to the goal line (keepFloat)
    keepStand: 1.0, keepDive: 2.1, keepDiveSpan: 1.3, keepV: 6.2, keepVSpan: 3, keepReact: 0.24, keepFloat: 0.08,
    half: 45, // minutes in a half
    extra: 22.5, // minutes in each period of extra time
    stopMin: 1, // fewest whole minutes of stoppage time a half
    stopMax: 5, // most
    rate: 7, // match seconds a second on screen (7: seven match minutes a minute)
    markBase: 0.45, // chance the nearest defender comes to mark the ball carrier, on their own goal line
    markDepth: 0.55, // … more by this the further up the field (all of it at the opponent's goal line)
    markRead: 0.3, // extra chance the marker reads the carrier's move whatever the guess (0: the guess alone)
    edge: 0.2, // how far the favourite's odds lift their reads (and lower their opponent's)
    runMin: 5, // fewest units an unmarked carrier runs before a defender comes (the pitch is 100 long)
    runMax: 12, // most
    pressMin: 3, // fewest units a press gains, still marked
    pressMax: 7, // most
    passFwd: 0.45, // chance an unmarked carrier with a man clear ahead of them plays it on to him rather than running on
    throughGain: 10, // how far ahead of the ball (units) that man has to be: nearer, the carrier takes the ground themselves
    passTaste: 1.4, // how keen a marked carrier is to pass it (1: as keen as to press or juke, in midfield)
    press: 0.35, // how far defenders are drawn toward the ball, within their place (0: they hold their shape)
    dfPass: 0.75, // chance a defender on the ball in their own half moves it on at once to the nearest free man ahead
    dfSafe: 0.35, // … which is cut out this share as often as another forward pass
    recycle: 0.5, // chance a carrier in the other half with nobody open ahead keeps it: back down the line, out to the other side
    crossTaste: 0.1, // how keen a side is to cross from out wide into the box (1: as keen as any pass), as a rule …
    crossLate: 1.2, // … and when they are behind late on (the last stretch of the second half, and extra time)
    crossCut: 0.9, // most a cross is cut out, into a set defence (fewer defenders in the box, less)
    keeperPunch: 0.4, // chance a corner the defence reads is punched clear by the keeper, up through the crowd (rather than headed clear)
    wingCross: 0.7, // how keen a winger (a wide forward or midfielder, deep in the other half) is to drive on down the touchline and cross it into the middle
    redirect: 0.25, // chance a ball crossed in is turned in with a foot stuck out (a redirect, hit at once) rather than headed or volleyed
    bicycle: 0.04, // chance a shot in the box off a ball popped up is a bicycle kick (more often wide or over)
    ownGoal: 0.05, // chance a shot blocked by a defender near his own goal goes in off him: an own goal
    handBall: 0.07, // chance a shot blocked by a body was blocked with an arm: a foul (a penalty in the box)
    passBase: 1.5, // match seconds any pass takes, however short …
    passPer: 0.38, // … and more for each unit it travels along the grass
    loftPer: 0.52, // … or in the air (a lofted ball, a clearance, a cross: slower across the ground)
    loft: 0.2, // chance a carrier with a man free a line or two ahead lofts it up to him
    loftSafe: 0.4, // a lofted pass is cut out this share as often as one along the grass
    clearTaste: 1, // how keen a defender in his own half is to clear it rather than pass (deep in his box: half as keen again)
    clearLine: 50, // how far up the field defenders still clear it, and never run with it (halfway: their own half)
    clearMin: 25, // shortest a clearance goes (units)
    clearMax: 45, // longest (past the other goal line: a goal kick to them)
    clearTouch: 0.15, // chance a clearance goes out over the touchline (a throw-in to the other side): more from out wide
    clearLoss: 0.55, // chance the other side wins a clearance where it lands
    dfTakeOn: 0.2, // how keen a defender in his own half is to press or juke, against the usual (he gets rid of it)
    chargeDown: 0.3, // chance a poke charges down a clearance struck under a mark
    foulTackle: 0.13, // chance a tackle is a foul (no card): a free kick, a penalty in the box
    foulPoke: 0.05, // … a poke
    boxFoul: 0.1, // in his own box a defender fouls (or is booked) this share as often (a foul there is a penalty)
    fkRange: 32, // furthest out (units from goal) a free kick is a set piece against a wall
    fkShot: 0.55, // chance a set-piece free kick is struck at goal (the rest crossed in); less out wide
    fkMiss: 0.55, // chance a free kick struck at goal over the wall misses (wide or over)
    wallBlock: 0.25, // chance the wall stops a free kick struck at goal
    setGoalKick: 16, // match seconds a goal kick takes to set up (the goalkeeper to the ball, the box cleared)
    setCorner: 16, // … a corner (the taker to the flag, the box filling)
    setFree: 10, // … a free kick in play (the other side back ten yards)
    setWall: 28, // … a free kick against a wall (the wall lined up, the goalkeeper shouting at it)
    setThrow: 8, // … a throw-in (the taker to the line)
    setPen: 36, // … a penalty (everyone out of the box but the kicker and the goalkeeper)
    holdMin: 18, // fewest match seconds a goalkeeper holds a caught ball while the other side gets back
    holdMax: 28, // most
    counterBoot: 0.6, // chance a goalkeeper who catches a shot off a fast break boots it at once three quarters of the way up the field
    breakSecs: 60, // a shot this soon (match seconds) after winning the ball in their own half is off a fast break
    pressRoom: 10, // a defender this near (units) is closing on an unmarked carrier …
    spacePass: 0.6, // … and with a man in space, the chance he gives it to him rather than run on into the mark
    replayStale: 150, // a replay that finds no calm moment this many match seconds after what it shows is let go
    tireRate: 0.000075, // legs a player loses each match second (a midfielder a little more, a defender less, the goalkeeper a quarter), over his own engine
    tireWork: 0.002, // legs lost each time a player is in a faceoff (on the ball or marking it)
    tireRest: 0.08, // legs back at half time and before extra time
    tiredEdge: 0.35, // how much fresher legs win a faceoff: the gap between the marker's legs and the carrier's leans the read
    tiredMiss: 0.12, // added to a shot's chance of missing, times how tired the shooter is (1 − legs)
    subLegs: 0.62, // a player this tired comes off at the next stoppage (second half and extra time), if the bench has one for his place
    subs: 5, // substitutions a side may make (one more in extra time)
    subWindows: 3, // stoppages a side may make them in (one more in extra time)
    pullMins: 7, // GL-2: minutes from the end of normal time (or extra time) a side a goal down may take its goalkeeper off for a forward
    pullKeeper: 0.35, // the chance it does, at each stoppage then, with a forward or a midfielder still on the bench
    standInSave: 0.45, // a stand-in in goal who reads the shot right keeps it out this often (a goalkeeper always does)
    pulledPress: 0.3, // how much less a side all out is marked on the ball (an extra man going forward)
    subSecs: 30, // match seconds a substitution takes (the board up, one off, one on)
    replayGap: 25, // match seconds at least between a moment and its replay (but a foul's, shown over its own free kick or penalty being set up)
    yellowTackle: 0.06, // chance a tackle is a foul worth a yellow card (a free kick to the side fouled)
    yellowPoke: 0.015, // … a poke
    straightRed: 0.02, // share of those tackles worth a straight red instead
    manDown: 0.08, // how much less often a side marks for each man it is down
    backPass: 0.5, // how keen a marked carrier is to play it back to the man behind, against their other picks (1: as keen as to press; more in their own half, less with a man open ahead)
    cover: 0.7, // chance another defender steps across to mark a carrier who has juked their mark, near the box (less further out)
    lineUp: 4, // how far the defence holds its line up the field, to catch forwards offside
    offside: 0.12, // chance a pass to a forward on the brink of the defence is offside
    interceptFwd: 0.06, // chance a forward pass is intercepted, from your own goal line
    interceptDepth: 0.5, // … more by this the further up the field it is played (into the defence)
    interceptBack: 0.02, // chance the safe ball back is intercepted
    backRelief: 0.3, // a pass back takes the pressure off: the chance the receiver is marked is this share of usual
    looseDef: 0.58, // chance the defending side wins a loose ball
    pokeLong: 0.4, // share of pokes knocked well away (half as far again), up off the grass
    pokeMin: 5, // nearest a poke knocks the ball away from the carrier (units; the pitch is 60 across)
    pokeMax: 16, // furthest (over the touchline it is out of play: a throw-in)
    pokeRun: 2.5, // a poke knocked toward the nearer touchline, where nobody is, runs on this many times as far across
    shootRange: 32, // furthest out (units from goal) anyone shoots, but rarely
    shootBox: 1, // chance a carrier free in the penalty box shoots (1: always; nobody passes in the box)
    shootFar: 0.08, // … at the edge of the box from outside it, falling away to none at the range (twice this out wide of the box)
    goalBox: 1, // … in the goal box (they hit it first time)
    snapMiss: 0.1, // … and misses this much more often than a shot they had time to set (hit at once)
    shootCover: 0.1, // a carrier who has just beaten their mark shoots at once as often as that, less this share for each defender still in the way
    missBase: 0.3, // chance a shot misses (wide or over) from on the goal line
    missPer: 0.022, // … more for each unit further out
    headerMiss: 0.15, // … more for a header
    angleMiss: 0.12, // … more from a tight angle out wide (where only the far post and far corner are open)
    coverMax: 4, // most targets defenders can take away from a shot from the centre (at least two stay open)
    keeperRead: 0.8, // extra chance the goalkeeper reads the target whatever the guess
    catch: 0.45, // share of saves caught, at an ordinary pace (the rest parried): fewer of a hard shot or one that bounces up in front of him (sport/ball.js)
    spill: 0.3, // … of the parried, the share spilled loose in front of goal rather than out for a corner (more off a bounce, a hard one)
    woodwork: 0.1, // share of misses only just one, off the post or the bar
    postIn: 0.2, // … of those, off the inside and in
    postBack: 0.45, // … back out into play, a loose ball in front of goal (the rest away behind)
    blockCorner: 0.65, // share of blocked shots knocked out for a corner (the rest loose)
    clearDef: 0.7, // chance the defence wins the ball when a corner is headed clear
    header: 0.6, // share of chances from a corner taken with the head
    keeperOut: 0.15, // chance the goalkeeper comes out to a through ball played into the box
    keeperWin: 0.72, // … and gets to it first (missed: an open goal)
    punt: 0.5, // share of caught balls punted deep (the rest rolled out to a defender)
    puntWin: 0.5, // chance the punting side wins the punt where it lands
    penMiss: 0.1, // chance a penalty misses
    penSave: 1 / 6, // chance a penalty on target is saved
    restGoal: 100, // match seconds after a goal before the kick-off (the reaction, the celebration, the replays)
    restShot: 21, // … after a shot (a miss again from behind the net, the reaction)
    pace: 1, // playback speed of the broadcast
    // the odds (run.js, globallPrice): from form and the records
    formEdge: 0.3, // how far the odds lean to the club in better form, at most
    formScale: 2, // the form gap that leans them three quarters of that way
    recordEdge: 0.15, // … to the better record (wins less losses), at most
    recordScale: 12, // the record gap that leans them three quarters of that way
    trueOdds: 1, // how much the odds really say who wins: 0 a coin flip whatever the price, 1 just as priced
    // the bets the Book takes on a match, besides the win (after extra time or penalties)
    betReg: true, // to win in normal time
    betProps: true, // props: how many of a stat, the game's or a side's (T2) and a player's (T3), over or under a line (docs/BOOK.md BK-12)
    betSpread: true, // the spread in goals (BK-10)
    betBy: true, byGoals: 2, // to win by a margin in normal time, and the margin in goals
  },
  // Kickball on the Sports Book's TV (docs/KICKBALL.md; the rules are in sport/kickball.js). The field is in units: the
  // bases 60 apart; times in seconds.
  kickball: {
    // the matchup engine's numbers (docs/MATCHUPS.md "Kickball", js/sport/kbplay.js): how fielders and runners get about
    // (feet a second: moveBase + moveSpd × their speed; accBase − accPow × their power to reach it; the turn back over
    // the head, turnBase − turnAgi × agility; a path longer than straight by lineTec × (1 − technique))
    moveBase: 13, moveSpd: 6, accBase: 0.95, accPow: 0.6, turnBase: 0.4, turnAgi: 0.3, lineTec: 0.12,
    // the first step off the kick (the jump matchup): a great read, a beat slow (× react)
    jumpGood: 0.6, jumpBad: 1.6,
    // a catch in the air: arm's reach on the run (feet), a dive's length (diveBase + diveAgi × catching agility), and how
    // hard the ball is (0 … 1, its numbers against the fielder's): a routine one, a liner, one only just got to, a dive
    reachRun: 4.5, diveBase: 3, diveAgi: 6, catchHard: 0.12, linerHard: 0.15, runHard: 0.15, diveHard: 0.4,
    // at the wall: a fielder's standing reach and leap (feet: leapBase + leapPow × catching power), the moment to plant
    // and go up, how hard (by how high over the wall it crosses: wallHard … + wallSpan at the top of their reach), the
    // ball's height off the foot; an infielder's leap for a ball in the air over the head (how hard at the top of the reach)
    standReach: 7.4, leapBase: 1.2, leapPow: 1.6, plant: 0.25, wallHard: 0.1, wallSpan: 0.4, footH: 1.5, leapHard: 0.35,
    // the outfield fence: how tall (feet: the drawn wall and the leap's), and a ball off it: the share of its pace that
    // comes back off the boards, and how long it takes
    fenceH: 7.5, caromE: 0.35, caromSecs: 0.9,
    // a ball on the ground (the field matchup): how hard a hop is (fieldHard + hopHard × the hop's hardness), a juggle
    fieldHard: 0.05, hopHard: 0.4, juggle: 0.1,
    // a throw (the throw matchup): how hard (throwHard + its length / throwFar, + throwRun on the run), off line (secs)
    throwHard: 0, throwFar: 600, throwRun: 0.15, offLine: 0.18,
    // reading a send (the send matchup): a beat late (secs held back), fooled (secs too bold); a liner's read for a
    // runner off the base
    readLate: 0.15, readFool: 0.3, linerRead: 0.1,
    // the kicker's read and the kick: how much the sides' edge weighs in each; foul flies: how close to the line to be reached
    // (degrees), how hard; a steal: what a great jump or a quick pop is worth (secs)
    readEdge: 4, fieldEdge: 3, kickEdge: 3, foulReach: 52, foulHard: 0.45, stealEdge: 0.15,
    // the matchup roll: how hard a man leans to his best play (a power), how much a difference in opposite traits moves
    // it, how much a second man adds
    pickSharp: 3, contest: 1.6, crowdShare: 0.3,
    innings: 9, // innings in a match (level after them: extra innings)
    ghost: true, // extra innings start with a runner on second
    fence: 185, // how far out the outfield fence is: a fly that far is a dinger
    zone: 0.62, // share of rolls aimed into the zone on a level count
    waste: 0.12, // … fewer for each strike the roller is ahead (more for each ball behind)
    ctl: 0.08, // chance a roll drifts a line from where it was aimed
    ctlFast: 0.05, // … more for a fast one
    ctlTrick: 0.06, // … more for a spin or a bounce
    ctlTired: 0.25, // … more by this when the arm is spent
    armSlow: 0.006, // arm a slow roll costs (a fresh arm is 1)
    armMod: 0.008, // … a moderate one
    armFast: 0.011, // … a fast one
    armTrick: 0.003, // … more for a spin or a bounce
    relArm: 0.3, // the arm left at which the manager brings in a relief roller
    relRuns: 4, // … or this many runs given up in the inning, on a tiring arm
    tiredRead: 0.15, // how much better kickers read a spent arm (the eye, the aim, the timing, the delivery)
    edge: 0.2, // how far the favourite's odds lift their reads (and lower their opponent's)
    boopSlow: 0.6, // how much more a roller goes slow to a booper
    place: 7, // lines a square kick is placed among (round the one it was aimed down)
    placeStep: 7, // … degrees apart
    // the kick (docs/MATCHUPS.md "The kick"): speed off the foot (feet a second) = kickV × the roll's pace (paceSlow,
    // paceMod, a fast one 1) × (kickBase + kickPow × the kicker's kicking power) × how well it was met (square 1, offV,
    // hookV, weakV) × the launch (escaped escV; driven 1 + drivePow; dead deadV)
    kickV: 114, paceSlow: 0.8, paceMod: 0.91, kickBase: 0.72, kickPow: 0.32, offV: 0.86, hookV: 0.8, weakV: 0.55, escV: 0.93, drivePow: 0.09, deadV: 0.78,
    // its angle (degrees): meant (flyA, linerA, groundA), lifted (liftA), under it (underA), over it (overA), a misread
    // bounce (bounceA) or roll (rollA); into the ground below groundTop, a liner below lineTop, a pop from popA; the air's drag (the longer it hangs)
    flyA: 30, linerA: 12, groundA: -6, chopA: -18, deepA: 8, earlyA: 4, liftA: 4, underA: 30, overA: -20, bounceA: 9, rollA: 10, groundTop: 5, lineTop: 19, popA: 40, drag: 0.2,
    // on the ground: the share of its speed kept into the ground, under which it is a dribbler (feet a second); a bunt's
    groundV: 0.62, dribV: 36, buntV: 0.24,
    // where it goes (degrees): aimed inside or outside the ball (aimSpread from centre each), a step off (offAngle),
    // hooked (hookAngle)
    aimSpread: 10, offAngle: 30, hookAngle: 56, sideAngle: 20, readSpread: 14,
    // how much the launch's margin moves the speed off the foot (a share) and the angle (degrees); the roll's own pace by the
    // roller's power (a share either side); how much backspin carries and topspin dips (a share)
    gapV: 0.18, gapA: 10, rollerPace: 0.16, spinCarry: 0.08,
    // how hard the ball is to kick, as the launch's engaged (0 … 1): to start, more for each step of pace, a kick a step
    // off, hooked, weak, a delivery misread; less off a spent arm
    launchHard: 0.32, launchFast: 0.07, launchOff: 0.12, launchHook: 0.18, launchWeak: 0.35, launchMisread: 0.15, launchTired: 0.2,
    // what a kicker means to do (intentOf): a deep fly for each of power, each ball ahead in the count, a sacrifice on,
    // behind late; a liner to start and for technique; two strikes shortening up; a grounder for each of speed; a bunt
    // for speed over power, less with the corners in
    wantDeep: 2, wantCount: 0.3, wantSac: 0.8, wantLate: 0.3, wantShort: 0.6, wantLine: 1, wantTec: 0.5, wantQuick: 2.2, wantChop: 1.6, wantBunt: 3.2, wantIn: 1.2,
    // a steal (a decision): the runner's speed less stealArm × the catcher's arm, more (stealTwo) with two out and in a
    // close game (less in a loose one), less for third (stealThird), against stealGo
    stealArm: 0.5, stealTwo: 0.08, stealThird: 0.25, stealGo: 0.63,
    // a hard roll off the plate with runners on (the block matchup): how hard to block (blockHard), more for pace, a
    // bounce, outside
    blockHard: 0.3, blockPace: 0.12, blockTired: 0.25,
    // the roller's approach (approachOf): how strongly each is called for: to attack the zone, and more for each ball
    // behind, against a weak kicker; the edges against a strong one; to make them chase when ahead; for a grounder with a
    // double play on; around a big kicker with first open (over aroundThreat of kicking power); to hold a quick runner
    appAttack: 1, appBehind: 0.7, appWeak: 0.8, appEdges: 0.8, appChase: 1.4, appGround: 1.1, appAround: 3, aroundThreat: 0.8, appHold: 1.2, tiredMiddle: 3,
    // the read (an edge): how much a roll read well lifts the kicker's numbers as they meet it; the reading technique over
    // which a kicker takes the first roll
    readBonus: 0.15, patience: 0.7, blackEye: 0.55, chaseEye: 0.6,
    // the corners in for a bunt (setFor): a kicker's running speed over their kicking power by more than buntThreat, and
    // how far in (feet)
    buntThreat: 0.3, creepIn: 16,
    sliceCurl: 10, // degrees a sliced kick (a spin misread) curls toward the kicker's pull side
    react: 0.35, // seconds before a fielder moves
    pickup: 0.8, // seconds to gather a ball that is down
    // fielding (FS-1): the glove's reach a step either side on the ground (feet); a dive's launch (secs) and how much sooner
    // it has to stop a ball to be tried; under this pace a ball is charged (feet a second); there this early (secs), set;
    // and how much later than the first point they can reach a fielder will take it to be set there (secs)
    reachGround: 2.2, diveLaunch: 0.15, diveWorth: 0.45, chargeV: 26, setEarly: 0.45, setWait: 0.35,
    // FR-1 the lead runner looked back (secs after the release); FR-2 a backup this far behind the bag; FR-3 an overthrow on
    // past the cover this far at the weakest arm (feet)
    lookBack: 0.15, backupDist: 22, overrun: 26,
    wallH: 3.6, // feet: a ball bouncing on that gets to the fence higher than this goes over (a ground-rule double)
    runBase: 17, // a runner's speed (units a second, the slowest)
    runSpd: 5, // … and how much more the quickest
    jump: 0.45, // seconds before the kicker is away
    lead: 9, // how far off the base a runner edges while the ball is on the ground
    throwBase: 62, // a throw's speed (units a second, the weakest arm)
    throwArm: 20, // … and how much more the strongest
    release: 0.45, // seconds to get a throw away
    tag: 0.25, // seconds a tag takes (a force takes none)
    leadoff: 5, // how far off the base a runner stands as the ball is rolled
    stealJump: 14, // how far off the base a runner stealing is as the roll crosses the plate
    stealSlow: 0.4, // seconds a slow roll gives a runner stealing before the catcher has it
    stealMod: 0.3, // … a moderate one
    stealFast: 0.1, // … a fast one
    stealOut: 0.25, // … and more for one outside (the catcher reaching across)
    stealPop: 0.5, // seconds the catcher takes to get the throw away
    hardCatch: 0.15, // a fly this close to not being caught sends the runners half-way (seconds)
    deep: 150, // a ball fielded nearer than this never gets a runner from first to third without an error
    sure: 0.25, // how far ahead of the runner the ball has to be for the out to be sure (seconds)
    bang: 0.1, // how close a force has to be for the umpire's call to go either way (seconds)
    tryFor: 0.25, // how far behind the runner a fielder still throws (seconds)
    cutDist: 105, // a throw longer than this goes through the cut-off, unless there is no time
    firstStays: 0.8, // FR-4 the first baseman leaves a ball the roller or second baseman can field within this much later (seconds)
    coverSet: 0.08, // FR-4 a cover on the bag this long before the throw arrives (seconds)
    sendMargin: 0.04, // how safe a base coach wants a runner to be before sending them (seconds)
    rollSecs: 1.15, // seconds a moderate roll takes to the plate, on screen
    windMin: 1.3, // shortest wait before a roll
    windMax: 2.6, // longest
    pace: 1, // playback speed of the broadcast
    // the odds (run.js): from form and the records
    formEdge: 0.3, // how far the odds lean to the team in better form, at most
    formScale: 2, // the form gap that leans them three quarters of that way
    recordEdge: 0.15, // … to the better record (wins less losses), at most
    recordScale: 12, // the record gap that leans them three quarters of that way
    trueOdds: 1, // how much the odds really say who wins: 0 a coin flip whatever the price, 1 just as priced
    // the bets the Book takes on a match, besides the win: to win by a margin, two of them
    betRuns: true, runsLow: 2, // to win by the smaller margin, and the margin in runs
    betProps: true, // props: how many of a stat, the game's or a side's (T2) and a player's (T3), over or under a line (docs/BOOK.md BK-12)
    betSpread: true, // the spread in runs (BK-10)
    betRunsBig: true, runsHigh: 5, // to win by the bigger margin, and that margin
  },
  // DribbleHoops on the Sports Book's TV (docs/DRIBBLEHOOPS.md; the rules are in sport/dribblehoops.js). The court is
  // in feet (94 by 50); times in seconds of the game clock.
  dribblehoops: {
    periodMins: 15, // minutes in a period (four of them)
    otMins: 5, // minutes in an overtime
    shotClock: 24, // seconds to get a shot up
    orebClock: 14, // … and what it is set to after an offensive rebound, or a foul on the mark
    backSecs: 8, // seconds to get the ball over halfway
    timeouts: 2, // timeouts a coach has each half (one at least in an overtime)
    toWindow: 120, // … called only this close to the end of a half (seconds)
    toMargin: 6, // … and, late in the match, only with the sides this close (points)
    toCall: 0.2, // chance a coach with the ball calls one at a possession in that window
    toLast: 0.75, // … with half a minute or less left
    toWind: 0.05, // wind everyone gets back in a timeout
    lastSecs: 4, // with fewer seconds left than this, the inbounds play is a catch and a shot
    inbRead: 0.4, // chance the defence reads who the inbounds play is for, whatever the guess
    inbCut: 0.15, // chance an inbounds pass that was read is tipped or cut out
    speed: 15, // the slowest player's speed (feet a second)
    speedSpan: 5, // … and how much more the quickest
    dribble: 0.85, // a player's speed with the ball, against without
    walkUp: 0.65, // … and bringing it up unpressed after a basket, against flat out
    passSpeed: 40, // a pass's speed (feet a second)
    markAt: 4, // a defender this close to the carrier has marked them (feet)
    helpReach: 14, // how far off a helper can be and still step across to a carrier (feet)
    recover: 1.3, // seconds a beaten marker is out of the play
    jukeFree: 0.9, // seconds a juke shakes the marker for
    windMins: 14, // minutes a middling player's wind lasts on the court
    restMins: 6, // minutes on the bench to get it all back
    tiredAt: 0.5, // the wind left at which a player starts to tire
    tiredSlow: 0.25, // how much slower a spent player is
    tiredShot: 0.08, // how much worse a spent player shoots
    tiredRead: 0.08, // how much worse a spent marker reads the carrier
    pressCost: 1.4, // how much faster a side pressing full court spends its wind
    subWind: 0.45, // a starter comes off at this much wind
    subBack: 0.9, // … and goes back on at this much
    closeMins: 3, // the starters are on for the last this many minutes of a close match
    restLead: 18, // ahead by this many in the last period, the starters sit
    breakWind: 0.12, // wind everyone gets back between periods
    halfWind: 0.3, // … and at half time
    holdMin: 0.25, // seconds a marked carrier sizes it up before the move, at least
    holdMax: 0.5, // … and at most
    callSecs: 0.5, // seconds it takes to call a play, the ball protected (unless it is called as they set)
    wRun: 1, // a marked carrier's lean to run
    wJuke: 0.9, // … to juke
    wPass: 1, // … to pass
    wShoot: 1, // … to shoot (by how good the marked shot is from there)
    wPlay: 0.9, // … to call a play
    dSteal: 0.15, // a marker's lean to go for the steal
    dChase: 1.2, // … to chase
    dBlock: 0.35, // … to put the hands up
    read: 0.06, // chance the marker reads the carrier's pick whatever the guess
    readHands: 0.2, // … more by the marker's hands over the carrier's handle
    trap: 0.12, // … more in the back court against a full-court press
    trapSteal: 1.6, // how much more a marker goes for the steal in a full-court press's trap
    trapCut: 1.3, // how much more often a pass out of the trap is cut out
    stripHas: 0.55, // chance a strip is the marker's ball (the rest are knocked loose)
    stripOut: 0.35, // chance a strip knocked loose goes out of bounds (the offence throws it in)
    strip: 0.55, // chance a reach that read the run takes the ball, between middling hands and a middling handle (else the carrier is stopped, the dribble gone)
    outlet: 0.4, // chance each teammate near a carrier with no dribble shakes their defender to be passed to
    playSteal: 0.04, // chance the marker gets the ball while a play is called (a second)
    need: 1.1, // how good a shot has to be to take it early in the shot clock (points it is worth on average)
    patience: 11, // … and how many seconds of the clock, from there down to the rush, it takes to stop being choosy
    rush: 6, // with this little on the clock, whoever has it shoots
    passMargin: 0.15, // how much better a teammate's shot has to be to pass to it
    hurryAt: 12, // from this much on the shot clock down to the rush, a pass has to be more and more clearly better than the shot in hand (seconds)
    hurryMargin: 0.5, // … how much better, at the rush (points a shot)
    passHold: 0.12, // seconds a pass takes over its flight: the throw and the catch (the pass was picked before it could be made)
    stepBack: 4, // how far inside the arc an open shooter will step back from (feet)
    cut: 0.025, // chance a pass is cut out, for each defender on its line
    cutLong: 0.1, // … more for a long pass (at 60 feet)
    lose: 0.03, // chance, each play, a defender off the ball loses their player
    loseTired: 1, // … how much more when spent
    ease: 0.6, // how much more a side that is well ahead loses its players (and a side well behind less)
    easeBy: 12, // … the lead at which that is in full (points)
    zoneLate: 0.3, // chance a zone is a step late to a ball swung across it
    oob: 0.2, // chance a loose ball goes out of play
    tipOut: 0.55, // … a tipped pass (off the defender: the offence keeps it)
    denyReach: 18, // a defender this close to the ball plays their player tight; further off, sags toward the basket (feet)
    dunkOpen: 0.97, dunkCov: 0.95, dunkMark: 0.8, // how often a dunk goes in: open, covered, marked
    layOpen: 0.9, layCov: 0.76, layMark: 0.54, // … a layup
    closeOpen: 0.64, closeCov: 0.5, closeMark: 0.36, // … a close shot (the paint)
    midOpen: 0.5, midCov: 0.38, midMark: 0.27, // … a mid-range shot
    threeOpen: 0.34, threeCov: 0.24, threeMark: 0.14, // … a three
    deepOpen: 0.22, deepCov: 0.14, deepMark: 0.07, // … a deep three
    skill: 0.25, // how much the best shooter's shot is better than a middling one's
    lane: 3, // feet from a pass's line a defender between the two is in its way (one who is not cannot cut it out)
    markLane: 0.7, // how nearly a pass must go past the marker for raised hands to be in its way (the cosine of the angle)
    pastMark: 0.6, // how much less a carrier likes a pass that has to go past their marker to a player who is not open
    clearPass: 0.2, // how much more a carrier likes a pass nobody is in the way of (points a shot)
    cycle: 0.6, // how much more a marked carrier passes when a pass is clear
    swing: 2.2, // how much more a defender off the ball is late after a pass than at any other moment (more for a long one)
    cycleSecs: 3, // seconds in which a second pass counts as the ball being moved (each makes the defence later, up to three)
    outside: 0.25, // how much better a shot from outside the paint has to be before it is taken
    contest: 1, // how much less a defender's hand costs a great shooter, and more a poor one
    setContest: 0.8, // how much more a hand costs with the defence set (time on the shot clock), against with the clock nearly gone
    setFrom: 6, // … no more than the table's cost with this little on the shot clock (seconds)
    setSpan: 10, // … and the full extra from this many seconds more
    threeContest: 1.4, // how much more a hand costs a three than a shot in the paint (a mid-range shot: halfway)
    deepContest: 1.7, // … a deep one
    batOut: 0.12, // chance a missed shot is batted out of the scrum to the perimeter instead of being rebounded
    batOff: 1.3, // … how much the offence's spacing makes it theirs (the perimeter is where its shooters stand)
    jukeShot: 0.03, // how much worse a shot is straight off a juke
    dunkNeed: 1, // the hops and height it takes to dunk (hops, and half of every foot over six)
    block: 0.07, // chance a marked shot is blocked, between two of a height
    goThrough: 0.6, // chance a driver goes through, not pulling up
    postMove: 0.55, // chance a forward or centre with a close shot under a hand goes to a post move (a fadeaway, a sky hook, a turnaround): a look one step cleaner
    breakOne: 0.55, // chance a carrier with only one defender back, the ball just won in play, pushes it as a break anyway
    sprint: 1.3, // a player's all-out sprint (a fast break), against their ordinary running speed: the fastest anyone goes
    takeoffBase: 4, // a dunk's take-off: feet from the rim at the least …
    takeoffHops: 6, // … and as many more for a player's hops (0 … 1) …
    takeoffSpeed: 0.5, // … and for each foot a second they are coming in at over 14 (a long dunk off a break: up to the free-throw line)
    takeoffMax: 15, // the furthest out anyone leaves the floor for a dunk (the free-throw line)
    gatherFt: 3.5, // the ground a dunker covers picking the ball up and taking the two steps before they leave the floor
    breakPush: 1.7, // how much faster a carrier on a fast break pushes the ball up the floor than their dribble otherwise goes
    setFeet: 0.35, // chance the defender at the rim sets their feet, not jumping
    rimRead: 0.15, // chance the defender at the rim reads the driver
    setTime: 0.2, // how long before the driver the feet have to be set for a charge (seconds)
    dish: 0.45, // chance a driver met by a helper gives it to the player left open
    switch: 0.5, // chance the screener's defender takes the carrier
    giveGo: 0.4, // chance the cutter's defender watches the ball on a give and go
    loopFree: 0.52, // chance the shooter's defender is caught on a loop
    loopSecs: 2, // seconds a loop takes
    wingFree: 0.5, // chance the small forward's defender is caught on the wing's cut to the rim
    wingSecs: 1.3, // seconds that cut takes
    triLate: 0.32, // chance a defender is late to a triangle's pass
    habit: 0.8, // how much a team leans to its own pick-up point
    pressWindow: 240, // a side behind presses full court only this close to the end of the match (seconds)
    pressLate: 0.9, // … and this often, from a dead ball
    pressInb: 0.06, // chance a full-court press cuts out the throw-in
    inbSecs: 0.7, // seconds the throw-in takes once the inbounder has the ball
    handSecs: 0.4, // seconds the referee takes to hand the ball to the inbounder
    refSpeed: 15, // the referee's top speed, jogging (feet a second): play waits for him to get to the ball, and to the line
    stopLast: 120, // in the last this many seconds of the match (and of an overtime), the clock stops after a basket until the throw-in is touched
    ftBack: 1.3, // seconds the ball takes to come back to the referee between free throws
    rebReach: 5, // how fast a rebounder's chance falls off with distance (feet)
    boxOut: 1.7, // the defence's edge on a rebound, being inside
    leak: 0.25, // chance a guard of the defending side leaks out as a shot goes up
    foulMark: 0.03, // chance of a foul on a faceoff
    foulShot: 0.12, // … on a marked shot
    foulCov: 0.35, // … on a covered one, against a marked one
    foulRim: 2, // … how much more at the rim (a close shot: as it is)
    foulMid: 0.3, // … a mid-range jump shot, against a close shot
    foulThree: 0.12, // … a three, against a close shot
    hookIn: 10, // a close shot this near the rim (feet) goes up as a hook, side on, one hand
    bankClose: 0.5, // chance a close shot from the angle goes off the glass
    bankMid: 0.25, // … a mid-range shot from the angle (more for a good mid-range shooter)
    foulTired: 1, // … how much more from a spent defender
    andOne: 0.16, // a fouled shot goes in at this much of its usual chance
    bonus: 5, // from this foul by a side in a period, a foul on the mark is two free throws
    foulOut: 6, // fouls and a player is out of the match
    ftBase: 0.8, // how often a middling shooter makes a free throw
    ftSkill: 0.6, // … and how much the shooter's own free throw moves it
    homeFt: 0, // how much worse the visitors' free throws are for the crowd
    ftSecs: 3.6, // seconds a free throw takes on screen
    edge: 0.06, // how far the favourite's odds lift its shots and reads
    clockRun: 1.25, // seconds of the game clock to a second of play while the ball is brought up or a break is run
    clockSet: 2, // … and once the ball is over halfway and the offence is set
    setSecs: 3, // the longest a throw-in from the sideline waits for everyone to walk to their places (seconds)
    replaySecs: 4.5, // the longest a basket is shown again over the walk up (seconds)
    pace: 1, // playback speed of the broadcast
    // the odds (run.js): from form and the records
    formEdge: 0.3, // how far the odds lean to the team in better form, at most
    formScale: 2, // the form gap that leans them three quarters of that way
    recordEdge: 0.15, // … to the better record (wins less losses), at most
    recordScale: 12, // the record gap that leans them three quarters of that way
    trueOdds: 1, // how much the odds really say who wins: 0 a coin flip whatever the price, 1 just as priced
    // the bets the Book takes on a match, besides the win: to win by a margin, two of them
    betBy: true, byLow: 6, // to win by the smaller margin, and the margin in points
    betProps: true, // props: how many of a stat, the game's or a side's (T2) and a player's (T3), over or under a line (docs/BOOK.md BK-12)
    betSpread: true, // the spread in points (BK-10)
    betByBig: true, byHigh: 12, // to win by the bigger margin, and that margin
  },
  // Grid Iron on the Sports Book's TV (docs/GRIDIRON.md; the rules are in sport/gridiron.js). The field is in yards
  // (100 by 53⅓, an end zone of 10 each end); times in seconds of the game clock; chances 0 … 1.
  gridiron: {
    campGames: 20, // GL-4 training camp: games' worth of reps, its offence against its own defence
    preGames: 3, // GL-4 the preseason: games' worth of reps against other teams
    preSwaps: 8, // GL-4 the most plays the preseason may swap in its book
    dayGames: 3, // GL-4 games' worth of reps each practice day between games
    quarterMins: 15, // minutes in a quarter (four of them)
    otMins: 10, // minutes in an overtime period
    timeouts: 3, // timeouts a side has each half
    whistle: 1.5, // … a pile that has stopped going forward this long (seconds) is whistled dead, the ball down at his forward progress
    huddleBreak: 20, // GK-11 the play clock as the huddle breaks (it starts at 40 as the play ends)
    breakSpread: 3, // … give or take, up to
    walkUp: 4, // … seconds from the break to set at the line
    hurrySet: 9, // … with no huddle, seconds from the end of the play to set at the line
    edge: 0.06, // how much a side's strength leans every one-on-one
    legs: 0.25, // how much fresher legs lean it
    mood: 0.12, // how much a frustrated side loses of them
    pickSharp: 3, // GM-1 how hard a player leans to his best move (1: a little, 4: nearly always it)
    pushOut: 2, // a tackle this near the sideline drives him out of bounds (yards)
    tecLift: 0.35, // GM-1 technique lifts a man's power, speed and agility toward what a better man would show (by this much, at technique 1)
    vBase: 4.6, // GM-1 top speed in a line, yards a second: this, …
    vSpd: 4.6, // … and this more at speed 1
    accLin: 7, // GM-1 getting up to speed (and pulling up) in a line, yards a second each second, by speed
    accTurn: 12, // GM-1 turning, cutting and shuffling across, yards a second each second, by agility
    gPow: 0.8, // GM-3 ground a power win drives (yards, at power 1)
    gSpd: 1, // GM-3 ground a speed win gets past him (yards, at speed 1)
    gAgi: 0.9, // GM-3 ground an agility win gets beside him (yards, at agility 1)
    powHold: 0.7, // GM-3 a loser keeps this part of the ground by his power (at power 1)
    spdHold: 0.6, // … by his speed, against speed (he keeps up)
    agiHold: 0.6, // … by his agility, against agility (he mirrors)
    square: 0.35, // GM-3 a holder who reads the move squares up again: this much of the ground taken back (yards along, and the part of it beside)
    routeSep: 3, // GM-14 a route's won ground is this much separation, times
    recover: 1.2, // GM-14 a cover behind closes the gap (yards a second, by how much quicker he is)
    contest: 2.2, // GM-2 a wrong read: how much the gap in their numbers decides it (MX-9: the chance an opposite pairing goes the stronger man's way, per point of gap; 4 tried 22 December and taken back: the line gained, the coverage lost, docs/GRIDIRON-LEVERAGE-PROPOSAL.md)
    crowdShare: 0.35, // GM-5 the others on a side of a matchup add this part of their number to its best man's
    downEdge: 10, // GM-10e going down: the runner's number over the tackler's, times this, is his share of the most he can get on (owner's calibration: a tenth ahead gets it all)
    spent: 0.7, // PU-3 a man whose wind is under this comes off when anyone else can play the place
    starEase: 0.4, // RD-4 a star receiver (his strengths in his hands or his feet) is open this much closer to a man (yards)
    starRead: 0.2, // RD-4 a star passer (his strengths in his eyes or his touch) reads a picture this much easier (a share of its number)
    starPlace: 0.25, // RD-4 a star arm's miss is this much smaller (a share)
    awayBall: 1.5, // RD-3 a ball he doubted goes this far away from the man (yards, less the better his touch)
    throwHard: 60, // (MX-4 a throw nobody can get to is the passer against the throw: its hardness 0.15 and one more for every this many yards it travels, to 0.9)
    feelBase: 1, // (PE-2 the pocket's feel: how far past a rusher's reach the passer feels him coming, in yards, before his reading)
    callNerve: 0.5, // (CI-5 how much a staff's nerve weighs the spread of what a call nets: a bold staff (its aggression over a half) likes the upside, a careful one how sure it is)
    feelArc: 3, // (PE-2 and this many yards more for a passer whose reading is all speed and technique, in proportion)
    placeEdge: 4, // (the throw escaped, GM-12k's way: placed this many yards × the passer's number over the cover's away from the cover, or toward him when the cover is the better; at most 1.5 yards)
    readCost: 0.45, // RD-6 a man reading the passer is this much slower on his man (a share, less the better his technique)
    rested: 0.85, // PU-3 a man who came off spent goes back on only once his wind is back to this
    snapTire: 0.002, // PU-3 a quiet snap's cost to his wind (before his stamina)
    runTire: 0.0009, // PU-3 … and each yard of hard running (at more than six-tenths of his top speed)
    tugTire: 0.0002, // PU-3 … and each contact he is in (a block, a rush, a tackle)
    hitTire: 0.024, // PU-3 … and each time he is taken down or takes a man down (a tackle, a sack)
    sideRest: 0.01, // PU-3 a man off the field gets this much of his wind back a snap
    seenK: 30, // PD-4 rolls before what the staff has seen of a man counts as much as what it had of him before
    irWeeks: 4, // PI-3 a man out this many games or more goes on injured reserve and his team signs a free agent
    market: 1, // OS the off-season as a market (1: the read of the season, wants, the 90 at camp, the cutdown, trades, the pool; 0: Stage 33's)
    confW: 0.5, // OS-1 the conference's winners count this much beside the division's winner
    chase: 0.08, // OS-3 a want this strong adds this share to a man's worth on a team's board
    classPer: 40, // OS-6 the draft class: this many young men for each team (seven rounds take seven; the rest are free agents)
    draftLean: 0.5, // OS-6 the class leans to the positions the league wants: their share up by this times the want
    draftLift: 0.03, // OS-6 … and those men a little better (young men grow into the roles that pay)
    campN: 90, // OS-5 the men a team takes to camp
    balance: 0.9, // OS-4 each man past the usual number at a place is worth this times the one before
    upside: 1, // OS-2 a young man's growth to his prime counts on the board (a year's growth each year to it, at most three)
    prodW: 0.02, // OS-2 a man's season (his production, against his position's) counts this much on the board
    tapeVet: 0.04, // OS-2 how far off a staff reads another team's man from his film (its own men half as far)
    campW: 0.4, // OS-5 what the staff saw of a man at camp counts this much at the cutdown
    tradeMax: 12, // OS-8 trades in an off-season, at most (a team one)
    tradeEdge: 0.01, // OS-8 … each side must gain this much on its own board
    poolPer: 10, // OS-7 the free agents left at a position after the off-season (the best; the rest mostly retire)
    wantDecay: 0.75, // OS-3r a team's wants are a list: the first counts in full, each after it this times the one before
    needW: 0.15, // OS-17 a place short of its usual number (or of what a roster must cover) counts this much more on the board
    orgDrift: 0.03, // OS-13 a front office's numbers (scouting, planning, dealing) move this much each season
    tryHarder: 0.1, // OS-15 a team that lost last season brings this much more to its off-season's rolls (none won: twice it)
    cap: 0, // OS-14 the salary cap a 53 (0: the league's, the average team's asking)
    payMin: 0.8, // OS-14 the least a man is paid
    payTop: 30, // OS-14 what the best man at the place that counts most asks
    payCurve: 3, // OS-14 the asking by a man's share of the league's men at his place, to this power
    payLean: 0.5, // OS-14 a place the league wants pays more, by this times the want
    rookieTop: 8, // OS-14 the first pick's pay (the rest falling to the least by the third round)
    closeGain: 2.5, // GM-14 … his won ground, times this, against the gap to the ball
    styleLean: 0.6, // GM-21 how much an aggressive man leans to power and an elusive one to agility and speed
    clockLean: 1.5, // GK-6 how hard a runner goes for the sideline (chasing) or stays off it (protecting)
    stripLate: 1.6, // GK-6 a defence chasing late goes for the ball this much more
    screenOff: 0.9, // GM-16 a screen's line lets the rush go and leaks out after (seconds)
    openTrail: 0.7, // GM-13 a man-covered receiver is open his man this far behind
    scrambleBack: 3, // … receivers come back toward him (yards)
    refLook: 30, // the officials: how far an official reads a foul (yards, by his sharpness)
    refSpan: 0.45, // … and how wide he looks either side of where he faces (radians)
    tiredFlags: 1.2, // tired players draw more flags
    twoAggr: 0.85, // MX-21 a side this bold (its aggression) goes for two whenever it scores, not only by the chart
    goAggr: 0.55, // MX-21 … and goes for it on fourth and short past midfield
    moodFlags: 1.5, // frustrated sides draw more flags
    moodFade: 0.97, // frustration fades this much a snap
    touchback: 35, // a kickoff into the end zone comes out to the (GR-2)
    shortSpot: 40, // a kickoff short of the landing zone or out of bounds: the ball at the
    fcGap: 3, // GR-14 … the cover this close (yards) to where it comes down, by what the returner sees (KP-9; 7 when the gap was a formula's)
    fgRange: 49, // a coach tries a field goal from this far (yards), more for a big leg
    betweenReal: 1, // GB-17 how much of the real time between plays the broadcast shows (1: all of it, as it passes)
    easeMin: 0.35, // GM-26 a man with no hurry in his job moves at least this share of his top speed …
    easeYds: 6, // … easing to it over this many yards from where he is going
    zip: 20, // GM-40 a pass's pace, yards a second: this, …
    zipArm: 10, // … and this more at arm 1 (the league's throws: 20 … 30 yards a second, as fast as the men are)
    gravity: 10.7, // GM-27 yards a second each second: how high a pass goes for its time in the air, how a loose ball falls and bounces
    rollDrag: 2.2, // GM-27 how quickly a loose ball on the grass skids and rolls to a stop (each second)
    carryYds: 12, // GM-24 an underneath zone man carries a vertical this far past his area's depth, up to the deep help
    cushion: 4, // GM-24 yards a deep defender keeps over the deepest receiver in his half
    lastPlay: 6, // GK-9 seconds left in a half that make it the last play: the kick in range, the heave out of it
    spikeSecs: 45, // GK-8 under this many seconds, chasing with no timeouts, the passer spikes it
    halfRest: 0.4, // legs back at half time
    quarterRest: 0.08, // legs back between quarters
    pace: 1, // playback speed of the broadcast
    breakGap: 210, // a break in a window only when this much of the game has aired since the last (seconds on screen)
    breakMust: 100, // … the two-minute warning, an injury and the end of a quarter: this much
    // the odds (run.js): from form and the records
    formEdge: 0.3, // how far the odds lean to the team in better form, at most
    formScale: 2, // the form gap that leans them three quarters of that way
    recordEdge: 0.15, // … to the better record (wins less losses), at most
    recordScale: 8, // the record gap that leans them three quarters of that way
    trueOdds: 1, // how much the odds really say who wins: 0 a coin flip whatever the price, 1 just as priced
    // the bets the Book takes on a game, besides the win: to win by a margin, two of them
    betBy: true, byLow: 7, // to win by the smaller margin, and the margin in points
    betByBig: true, byHigh: 14, // to win by the bigger margin, and that margin
    betSpread: true, // the spread in points (BK-10)
    betProps: true, // props (BK-12): the game's and each side's (T2: touchdowns, yards, sacks, interceptions) and the players' (T3: yards, touchdowns, catches, tackles, sacks, interceptions, field goals)
  },
};
