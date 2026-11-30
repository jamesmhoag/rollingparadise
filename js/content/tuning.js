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
  },
  // losing
  penalty: {
    diceTaken: 2, // dice the winner takes from your pouch when you lose a table bout (you always keep one)
    interventionShare: 0.5, // the share of your wager an Intervention takes
    barLossPaysDrink: true, // losing a bar bout buys your opponent the drink
  },
  // the shops (prices and stock floor by floor are in content/shops.js: Build mode's Shops section; discounts, punches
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
  book: {
    houseEdge: 0.95, // odds pay this share of the fair price
  },
  // Prize Packing on the Sports Book's TV (docs/SPORTS-TV.md; the rules are in sport/packing.js)
  packing: {
    rounds: 3, // rounds in a match
    shoots: 20, // shoots in a round
    roundClock: 120, // the clock at the start of a round, in seconds (each shoot takes roundClock ÷ shoots)
    read0: 0.6, // chance the defense reads the move at neutral (blocks the shoot)
    read1: 0.78, // … from a grip: reads the part the hold goes for, and escapes before it goes on
    read2: 0.8, // … from a hold: slips the part being worked, and escapes before the pin or the tap
    edge: 0.2, // how far the favourite's odds lift their reads (and lower their opponent's)
    ptsHold: 2, // what the attacker scores when the defense escapes a grip
    ptsDanger: 4, // … escapes a hold (a takedown to danger)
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
    trueOdds: 0, // how much the odds really say who wins: 0 a coin flip whatever the price, 1 just as priced
  },
};
