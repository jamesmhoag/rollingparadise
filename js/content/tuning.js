// The gameplay tuner: the numbers behind the game's systems (not any one trick or chip). Edit them in Build mode
// (Gameplay tuner) or here. Tables of things (drinks, wallets, jackets, sports, odds, chip tiers, floors) are edited
// in Build mode's tables; the tuner links to them.
export const TUNING = {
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
    rounds: 3, // rounds in a match
    shoots: 20, // shoots in a round
    roundClock: 120, // the clock at the start of a round, in seconds (each shoot takes roundClock ÷ shoots)
    read0: 0.6, // chance the defense reads the move at neutral (blocks the shoot)
    read1: 0.78, // … from a grip: reads the part the hold goes for, and escapes before it goes on
    read2: 0.8, // … from a hold: slips the part being worked, and escapes before the pin or the tap
    edge: 0.2, // how far the favourite's odds lift their reads (and lower their opponent's)
    ptsTakedown: 2, // what the attacker scores for a takedown into a grip
    ptsHoldOn: 2, // … for putting a hold on from the grip (a takedown to danger: 4 in all)
    ptsHold: 2, // what the attacker scores when the defense escapes a grip
    ptsDanger: 4, // … escapes a hold (a takedown to danger)
    reverse: 1, // how much a defender who reads the move favours breaking out through its opposite part (a reversal) over each of the other two (1: no more or less; 0: never)
    techLead: 15, // a lead this big ends the match (0: never)
    holdMin: 1.2, // shortest wriggle before a shoot resolves, in seconds
    holdMax: 4.8, // longest
    quick: 0.25, // share of shoots decided fast (well under the shortest wriggle)
    pace: 1, // playback speed of the broadcast
    // the odds (run.js, packingPrice): from the streaks, or the records when the streaks are level
    streakEdge: 0.4, // how far the odds lean to the packer on the better streak, at most
    streakScale: 4, // the streak gap that leans them three quarters of that way
    recordEdge: 0.2, // how far they lean to the better record when the streaks are level, at most
    recordScale: 12, // the record gap (wins less losses) that leans them three quarters of that way
    trueOdds: 1, // how much the odds really say who wins: 0 a coin flip whatever the price, 1 just as priced
    // the bets the Book takes on a match, besides the plain win
    betFinish: true, // to win by a finish (a pin or a submission)
    betProps: true, // props: how many of a stat, the game's or a side's (T2) and a player's (T3), over or under a line (docs/BOOK.md BK-12)
    betSpread: true, // the spread on points: the favourite to win by more than the line, the underdog to lose by less (docs/BOOK.md BK-10)
    betRound: true, // to win by a finish in a named round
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
    tiredSquare: 0.35, // chance a kick a step off is hit square anyway, off a spent arm
    eye: 0.5, // chance the kicker sees whether the roll is in the zone (and takes or kicks by it)
    take: 0.36, // chance a kicker who cannot tell takes it, on a level count
    readAim: 0.26, // chance the kicker reads the line whatever the guess
    readTime: 0.26, // … the speed
    readDel: 0.25, // … the delivery (and so gets the kick they meant)
    edge: 0.2, // how far the favourite's odds lift their reads (and lower their opponent's)
    hedge: 2.2, // how much a volume kicker (spots 1–2) leans to the middle and the moderate
    boopFast: 2.2, // how much a booper (spots 3–5) leans to timing it fast
    boopSlow: 0.6, // how much more a roller goes slow to a booper
    boopMiss: 0.25, // chance a booper a step off swings clean through it
    boop: 0.14, // how much further the hardest kicker's fly or liner carries (and the softest's less)
    powSlow: 0.55, // how far a kick carries off a slow roll, against a fast one
    powMod: 0.8, // … off a moderate one
    powFast: 1, // … off a fast one
    offPow: 0.72, // … and a kick a step off, against a square one
    place: 5, // places a square kick picks from (it goes to the one furthest from a fielder)
    sliceCurl: 10, // degrees a sliced kick (a spin misread) curls toward the kicker's pull side
    flyMin: 138, // the shortest a square fly off a fast roll carries
    flySpan: 80, // … and how much further the longest
    hangBase: 1.3, // seconds a fly hangs, kicked no distance
    hangPer: 70, // … and a second more for each this many units it carries
    chase: 13, // a fielder's speed to a ball (units a second, the slowest)
    range: 11.5, // an infielder's speed across to a grounder
    react: 0.35, // seconds before a fielder moves
    catchSoft: 0.35, // how sharply a catch goes from sure to hopeless as the time runs out (seconds)
    catchMax: 0.97, // the surest catch
    pickup: 0.8, // seconds to gather a ball that is down
    bobble: 0.03, // chance a fielder bobbles it (an error)
    hopBobble: 1, // … on a ball down, times how hard its hop and pace make it (sport/ball.js hardness: a roller 0.7, a short hop 1.7, an in-between hop 2.3)
    wallH: 3.6, // feet: a ball bouncing on that gets to the fence higher than this goes over (a ground-rule double)
    wild: 0.02, // chance a throw to a base is wild (every runner a base more)
    misthrow: 0.05, // chance the fielder throws to the wrong base
    foulCatch: 0.08, // chance a fly or a pop kicked foul is caught for an out
    doubleOff: 0.05, // chance a liner caught in the infield doubles a runner off their base
    robReach: 6, // how far over the fence a fly can still be pulled back at the wall (units)
    rob: 0.3, // chance an outfielder there in time pulls back a fly that is only just over: a robbed dinger is a catch
    runBase: 17, // a runner's speed (units a second, the slowest)
    runSpd: 5, // … and how much more the quickest
    jump: 0.45, // seconds before the kicker is away
    lead: 9, // how far off the base a runner edges while the ball is on the ground
    throwBase: 62, // a throw's speed (units a second, the weakest arm)
    throwArm: 20, // … and how much more the strongest
    release: 0.45, // seconds to get a throw away
    tag: 0.25, // seconds a tag takes (a force takes none)
    leadoff: 5, // how far off the base a runner stands as the ball is rolled
    steal: 0.05, // chance a runner of middling speed goes with the roll, the base ahead open (the quickest, three times that)
    stealJump: 14, // how far off the base a runner stealing is as the roll crosses the plate
    stealSlow: 0.4, // seconds a slow roll gives a runner stealing before the catcher has it
    stealMod: 0.3, // … a moderate one
    stealFast: 0.1, // … a fast one
    stealOut: 0.25, // … and more for one outside (the catcher reaching across)
    stealPop: 0.5, // seconds the catcher takes to get the throw away
    stealNoise: 0.4, // how far a steal's timing can be out either way (seconds)
    wildRoll: 0.004, // chance a roll not kicked gets by the catcher with runners on (a fast one off the plate outside, fifteen times that)
    reach: 0.12, // seconds a good fielder makes up with a dive or a leap
    hardCatch: 0.15, // a fly this close to not being caught sends the runners half-way (seconds)
    deep: 150, // a ball fielded nearer than this never gets a runner from first to third without an error
    sure: 0.25, // how far ahead of the runner the ball has to be for the out to be sure (seconds)
    jar: 0.15, // chance a runner charging the catcher at the plate jars the ball loose (and is safe)
    bang: 0.1, // how close a force has to be for the umpire's call to go either way (seconds)
    tryFor: 0.25, // how far behind the runner a fielder still throws (seconds)
    cutDist: 105, // a throw longer than this goes through the cut-off, unless there is no time
    sendMargin: 0.04, // how safe a base coach wants a runner to be before sending them (seconds)
    coachNoise: 0.5, // how far out a coach's judgement of that can be (seconds)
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
    quarterMins: 15, // minutes in a quarter (four of them)
    otMins: 10, // minutes in an overtime period
    otMax: 3, // overtime periods at most before the game is settled on a coin
    timeouts: 3, // timeouts a side has each half
    huddleSecs: 33, // seconds off the clock between plays with a huddle (the play clock is 40)
    hurrySecs: 13, // … with no huddle (behind late, the two-minute drill)
    snapSpread: 8, // … give or take, up to
    edge: 0.06, // how much a side's strength leans every one-on-one
    legs: 0.25, // how much fresher legs lean it
    mood: 0.12, // how much a frustrated side loses of them
    w_in: 1, // the offence calls: an inside run
    w_out: 1, // … an outside run
    w_quick: 1, // … a quick pass
    w_deep: 1, // … a deep pass
    w_screen: 1, // … a screen
    w_pa: 1, // … play action
    d_box: 1, // the defence calls: stack the box
    d_zone: 1, // … zone
    d_man: 1, // … man
    d_blitz: 1, // … a blitz
    d_prevent: 1, // … prevent
    pickSharp: 3, // GM-1 how hard a player leans to his best move (1: a little, 4: nearly always it)
    readSharp: 0.6, // GM-2 how well technique reads the move coming (times his technique)
    reverse: 0.11, // GM-2 a right read turns it round (times the reader's number in the opposite move over the move's)
    breakTackle: 0.35, // … a runner reading the tackle right makes him miss (in place of the line above)
    sideline: 0.5, // … less by the sideline (times)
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
    pastAlong: 0.8, // GM-3 a man this far past the one holding him is free (yards)
    pastSide: 1.8, // … or this far beside him (yards)
    rushPast: 0.55, // GM-3 a pass rusher is free round his blocker this much sooner (times the two above): the blocker is backing up, not driving
    routeSep: 3, // GM-14 a route's won ground is this much separation, times
    recover: 1.2, // GM-14 a cover behind closes the gap (yards a second, by how much quicker he is)
    avoid: 0.25, // GM-1 a quicker man makes one who cannot turn with him miss before they meet (by the gap in agility)
    contest: 2.2, // GM-2 a wrong read: how much the gap in their numbers decides it
    crowdShare: 0.35, // GM-5 the others on a side of a matchup add this part of their number to its best man's
    carrySpeed: 0.96, // a ball carrier's speed, times his own (the ball in his arm)
    reach: 1.1, // GM-10 how close a tackler comes before the tackle is a matchup (yards)
    diveReach: 2.2, // … a dive from further off (yards)
    diveTry: 0.3, // … a tackler a step short dives (each tenth of a second)
    fitLB: 0.6, // GM-15 seconds after the handoff the linebackers read the run before they fit it
    fitS: 0.4, // … the safeties come down
    fitCB: 0.4, // … the corners leave their men
    comboOff: 0.5, // GM-5 a double team's second blocker comes off it to the second level after (seconds)
    missYds: 3, // GM-14 a throw off target comes down this far from him (yards, more the deeper it goes)
    adjustReach: 3.5, // GM-14 … he can get to one this near (yards), by beating the throw
    closeReach: 4.5, // GM-14 a defender this near the catch can try to close on it (yards)
    closeGain: 2.5, // GM-14 … his won ground, times this, against the gap to the ball
    bite: 0.6, // GM-20 seconds a defender who bites on a fake plays it (more by the margin)
    pumpTry: 0.35, // GM-20 a passer whose read is covered pump fakes at the cover
    slideAt: 3, // GM-13 a running passer past the line slides when a tackler is this near (yards)
    ppRun: 0.35, // GK-2 a pass is this likely at a running distance (1st and 10 or less, 2nd and 7 or less, 3rd and 1) …
    ppPass: 0.75, // … and this at a passing one (1st and 15, 2nd and 10, 3rd and 3 or more); between, between
    concede: 0.5, // GK-4 a comfortable offence (13 up, not aggressive) passes on 3rd and long this much as often
    draw: 0.35, // GK-1 an inside run on a passing down is a draw
    toFirst: 0.7, // GK-6 chasing in the last two minutes, a timeout after a first down
    deepPunt: 0.15, // GK-3 a punt from inside his own 10 is blocked more, by this much a yard nearer
    styleLean: 0.6, // GM-21 how much an aggressive man leans to power and an elusive one to agility and speed
    clockLean: 1.5, // GK-6 how hard a runner goes for the sideline (chasing) or stays off it (protecting)
    stripLate: 1.6, // GK-6 a defence chasing late goes for the ball this much more
    screenOff: 0.9, // GM-16 a screen's line lets the rush go and leaks out after (seconds)
    checkOut: 0.9, // GM-12 a back checking for the blitz goes out to his route after (seconds)
    routeReach: 8, // GM-14 a cover this near a receiver plays his route's steps (yards)
    openTrail: 0.7, // GM-13 a man-covered receiver is open his man this far behind
    openNear: 1.8, // … and nobody nearer than (yards)
    holdOn: 2.2, // GM-13 after his reads, seconds a quarterback hangs on before he throws it away
    qbRun: 0.25, // … he runs when there is room
    scrambleBack: 3, // … receivers come back toward him (yards)
    acc: 0.9, // a throw is on target
    accSkill: 0.6, // … more for the better passer
    accFall: 0.02, // … less each yard past 12
    hurry: 0.25, // … less hurried
    tip: 0.02, // GM-13 a rusher in front of the passer, in his block, tips the throw
    tipPick: 0.18, // … and it comes down to him
    breakOn: 0.25, // GM-14 seconds before the cover breaks on a ball in the air
    breakRange: 16, // … from as far as (yards)
    ballReach: 1.6, // … a defender this near where it comes down plays the ball (yards)
    pickAt: 0.2, // … a won play on the ball is a pick (undercut or high-pointed)
    catchOn: 0.85, // a throw on target with no one on the ball is caught
    handsSkill: 0.4, // … more for better hands
    sackStrip: 0.15, // GM-11 a sack with a swipe knocks the ball out
    strip: 0.12, // … a tackle with a strip
    hitFumble: 0.03, // … a big hit
    holdTry: 0.05, // GM-17 a beaten blocker grabs (more for the tired, the frustrated, the undisciplined)
    holdSeen: 0.6, // … and the flag flies
    preFlag: 0.022, // a flag before the snap (false start, offside, delay)
    playFlag: 0.018, // a defender holds on a pass play (at this, times)
    dpi: 0.15, // GM-14 a won play on the ball with a hit draws interference
    roughFlag: 0.012, // roughing the passer on a sack or a hurry
    maskFlag: 0.01, // GM-17 a big hit grabs the face mask
    tiredFlags: 1.2, // tired players draw more flags
    injury: 0.006, // a hit hurts a man (more for the tired, less for those with stamina)
    injShort: 0.6, // … he is off a few snaps
    injGame: 0.3, // … the rest of the game (the rest: out for weeks)
    moodFlags: 1.5, // frustrated sides draw more flags
    moodFade: 0.97, // frustration fades this much a snap
    touchback: 35, // a kickoff into the end zone comes out to the (GR-2)
    shortSpot: 40, // a kickoff short of the landing zone or out of bounds: the ball at the
    kickSpread: 18, // where a kickoff comes down, give or take (yards)
    kickOob: 0.03, // a kickoff goes out of bounds
    onside: 0.2, // an onside kick is recovered by the kicking side
    puntSpread: 14, // how far a punt goes, give or take (yards)
    puntOob: 0.12, // a punt goes out of bounds
    fairCatch: 0.85, // GR-14 a returner with the cover on him (closer than fcGap as it comes down) waves for a fair catch
    fcGap: 7, // GR-14 … the cover this close (yards)
    muff: 0.02, // a punt is muffed
    puntBlock: 0.008, // a punt is blocked
    blockKick: 0.012, // a field goal or extra point is blocked
    fgBase: 0.97, // a field goal from 30 yards
    fgLeg: 0.12, // … more for a big leg
    fgAim: 0.12, // … more for a good aim
    fgFall: 0.011, // … less for each yard past 30
    fgFall2: 0.03, // … and less again for each past 48
    fgRange: 49, // a coach tries a field goal from this far (yards), more for a big leg
    goShort: 0.4, // on fourth and short past midfield, a coach goes for it
    twoBase: 0.08, // a side goes for two without the chart telling it to (by its aggression)
    toDefence: 0.55, // behind late, the defence stops the clock with a timeout
    toOffence: 0.45, // behind late, the offence saves the clock with one
    toBadCall: 0.15, // a timeout to get out of a call that will not work
    betweenReal: 1, // GB-17 how much of the real time between plays the broadcast shows (1: all of it, as it passes)
    audible: 0.25, // GK-7 the passer checks out of a call that will not work against the defence (times his passing)
    hotRead: 0.25, // GM-23 the passer sees the blitz coming and throws hot (times his passing)
    greenDog: 0.5, // GM-22 seconds before a man-coverage defender whose man stays in to block reads it and rushes
    greenDogP: 0.3, // GM-22 how often he does (on a screen, nearly always: the line lets him through)
    reachOn: 2.2, // GM-25 a receiver this near where a good throw comes down gets to it (his last steps and his reach); further, he has to beat the throw
    easeMin: 0.35, // GM-26 a man with no hurry in his job moves at least this share of his top speed …
    easeYds: 6, // … easing to it over this many yards from where he is going
    gravity: 10.7, // GM-27 yards a second each second: how high a pass goes for its time in the air, how a loose ball falls and bounces
    rollDrag: 2.2, // GM-27 how quickly a loose ball on the grass skids and rolls to a stop (each second)
    catchTackle: 0.5, // GM-25 a catch made with the cover on him (held at the catch point): hit as it comes in, this often
    carryYds: 12, // GM-24 an underneath zone man carries a vertical this far past his area's depth, up to the deep help
    cushion: 4, // GM-24 yards a deep defender keeps over the deepest receiver in his half
    help: 0.6, // GM-22 the deep safety shades over the offence's best receiver
    hailBat: 0.15, // GK-9 each extra defender under the heave bats it down
    lastPlay: 6, // GK-9 seconds left in a half that make it the last play: the kick in range, the heave out of it
    spikeSecs: 45, // GK-8 under this many seconds, chasing with no timeouts, the passer spikes it
    spike: 0.85, // GK-8 how often he does
    ice: 0.5, // a timeout to ice the kicker
    defer: 0.85, // the winner of the toss defers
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
