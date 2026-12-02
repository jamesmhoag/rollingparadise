// Beast Racing's steeds (docs/BEASTRACE.md, Stage 14): twenty kinds of beast in three realms (dry land, the wet and the
// air), and a stable of 100, five to a kind. A card of heats is drawn from it (sport/beastrace.js meet()): no beast runs
// twice on a card; the rest run the undercard. Each beast has a career before the House
// started keeping count (run.js adds every race since, kept in this browser). No dependencies.
//
// A kind: how it is made (plan: 'four' legs, 'sprawl' (legs out to the side, body and tail swinging), 'legs' (six or
// eight, in waves) or 'wing' (a flier, a shadow under it)), its build ('heavy', 'middle', 'light': who is moved in a
// bump), its coat (a tone: 'white', 'hint', 'ever', 'mid', 'shade'), the style its kind leans to, and its own way of
// running, each set against the horse's (which has none):
//   brk: its break (+ sharper, − slower: shifts the roll at the gate); away: how fast it gets to its pace from the gate;
//   early: its pace sent on (a share more or less); tank: its tank; kick: its pace asked;
//   cover: what it saves covered up (1: the usual; 0: nothing); shade: how much cover it gives the one behind (1: the usual);
//   wet: pace gained for each step the going is off (fast, good, muddy, sloppy), on top of what everyone loses;
//   flier: does not feel the going, feels the wind (wind: how much);
//   straights, turns: pace there; glide: tank saved with nobody in reach ahead; lone: tank more alone on the lead;
//   pack: pace asked with a tiring runner in reach ahead; read: its edge on the read, moving and defending;
//   rail: its rail move read less often; beside: how much worse a runner head and head with it reads;
//   sidle: a change of path costs it nothing; bear: chance a beat it bears out a path on a turn;
//   solid: never the one moved in a bump (nor checked by one); dust: kickback is nothing to it; firm: a check costs
//   it less.
// base: the kind's pace as a whole, the number the report balances the kinds with (BA-4).
export const KINDS = {
  bear: { plan: 'four', realm: 'land', build: 'heavy', coat: 'shade', style: 'speed', brk: 0.3, away: 1.15, early: 0.01, tank: 0.97, solid: 1, base: 1.0007 },
  elk: { plan: 'four', realm: 'land', build: 'middle', coat: 'ever', style: 'stalker', straights: 0.004, turns: -0.005, base: 0.9996 },
  horse: { plan: 'four', realm: 'land', build: 'middle', coat: 'mid', style: 'stalker', base: 1.0014 },
  crocodile: { plan: 'sprawl', realm: 'wet', build: 'heavy', coat: 'mid', style: 'speed', brk: 0.25, away: 1.2, kick: -0.01, tank: 1.01, wet: 0.0015, shade: 0.5, dust: 1, base: 0.9971 },
  newt: { plan: 'sprawl', realm: 'wet', build: 'light', coat: 'hint', style: 'closer', brk: -0.2, wet: 0.002, rail: 0.15, dust: 1, kick: 0.004, base: 0.9995 },
  vulture: { plan: 'wing', realm: 'air', build: 'middle', coat: 'shade', style: 'closer', brk: -0.3, away: 0.8, flier: 1, wind: 1, glide: 0.1, cover: 0.5, kick: 0.006, base: 1.0032 },
  wolf: { plan: 'four', realm: 'land', build: 'middle', coat: 'hint', style: 'stalker', cover: 1.6, pack: 0.01, lone: 0.08, base: 0.9986 },
  elephant: { plan: 'four', realm: 'land', build: 'heavy', coat: 'hint', style: 'midpack', brk: -0.2, away: 0.7, firm: 0.5, bear: 0.04, solid: 1, tank: 1.02, base: 1.0044 },
  beetle: { plan: 'legs', realm: 'land', legs: 6, build: 'heavy', coat: 'shade', style: 'midpack', tank: 1.04, kick: -0.012, dust: 1, solid: 1, base: 0.9984 },
  wasp: { plan: 'wing', realm: 'air', build: 'light', coat: 'white', style: 'speed', brk: 0.1, early: 0.015, tank: 0.97, flier: 1, wind: 1.5, beside: 0.1, base: 0.9999 },
  scorpion: { plan: 'legs', realm: 'land', legs: 8, build: 'middle', coat: 'ever', style: 'stalker', sidle: 1, base: 0.9991 },
  raven: { plan: 'wing', realm: 'air', build: 'light', coat: 'shade', style: 'closer', flier: 1, wind: 1, read: 0.08, kick: 0.004, base: 0.9987 },
  heron: { plan: 'wing', realm: 'air', build: 'middle', coat: 'hint', style: 'stalker', brk: -0.1, flier: 1, wind: 1.2, glide: 0.06, kick: 0.003, base: 1.0005 },
  moth: { plan: 'wing', realm: 'air', build: 'light', coat: 'mid', style: 'speed', brk: 0.1, early: 0.01, tank: 0.98, flier: 1, wind: 2, base: 1.0008 },
  goose: { plan: 'wing', realm: 'air', build: 'middle', coat: 'white', style: 'midpack', flier: 1, wind: 0.8, cover: 1.6, pack: 0.008, base: 0.9992 },
  frog: { plan: 'sprawl', realm: 'wet', build: 'light', coat: 'ever', style: 'closer', brk: -0.1, wet: 0.0022, kick: 0.006, tank: 0.98, base: 0.9996 },
  otter: { plan: 'four', realm: 'wet', build: 'light', coat: 'mid', style: 'stalker', wet: 0.002, rail: 0.1, base: 0.9993 },
  hippo: { plan: 'four', realm: 'wet', build: 'heavy', coat: 'hint', style: 'speed', brk: 0.15, wet: 0.0015, solid: 1, tank: 0.98, base: 1.0004 },
  turtle: { plan: 'sprawl', realm: 'wet', build: 'heavy', coat: 'ever', style: 'midpack', brk: -0.25, away: 0.8, wet: 0.0015, dust: 1, solid: 1, tank: 1.05, kick: -0.012, base: 1.0012 },
  camel: { plan: 'four', realm: 'land', build: 'middle', coat: 'hint', style: 'midpack', tank: 1.03, wet: -0.0015, kick: -0.004, base: 1.0006 },
};
export const KIND_IDS = Object.keys(KINDS);
// Where each kind races: in the air, in the wet or on dry land. A heat on the card is run by one realm, or (the zoo
// heat) by everyone.
export const REALMS = ['land', 'wet', 'air'];
export const realmOf = (kind) => KINDS[kind]?.realm || 'land';
export const STYLES = ['speed', 'stalker', 'midpack', 'closer'];

// the stable: name (10 letters at most: the bar's width), kind, its running style (its kind's lean unless it has its
// own), the career (starts, wins, places: seconds, shows: thirds) and form (−2 … +2)
export const BEASTS = [
  { name: 'Grizzle', kind: 'bear', starts: 14, wins: 3, places: 2, shows: 2, form: 1 },
  { name: 'Honeypaw', kind: 'bear', style: 'stalker', starts: 9, wins: 1, places: 1, shows: 3, form: 0 },
  { name: 'Tinehart', kind: 'elk', starts: 17, wins: 2, places: 4, shows: 3, form: 0 },
  { name: 'Bugle Boy', kind: 'elk', style: 'midpack', starts: 6, wins: 1, places: 0, shows: 1, form: -1 },
  { name: 'Plain Jane', kind: 'horse', starts: 21, wins: 4, places: 4, shows: 3, form: 1 },
  { name: 'Reliable', kind: 'horse', style: 'closer', starts: 33, wins: 5, places: 6, shows: 7, form: 0 },
  { name: 'Snapjaw', kind: 'crocodile', starts: 12, wins: 2, places: 1, shows: 1, form: -1 },
  { name: 'Mudlark', kind: 'crocodile', starts: 8, wins: 1, places: 2, shows: 0, form: 2 },
  { name: 'Slipstream', kind: 'newt', starts: 15, wins: 2, places: 3, shows: 2, form: 0 },
  { name: 'Puddlejump', kind: 'newt', style: 'midpack', starts: 7, wins: 0, places: 1, shows: 2, form: 1 },
  { name: 'Last Call', kind: 'vulture', starts: 19, wins: 3, places: 2, shows: 4, form: 0 },
  { name: 'Thermal', kind: 'vulture', starts: 5, wins: 1, places: 0, shows: 0, form: -2 },
  { name: 'Packmate', kind: 'wolf', starts: 16, wins: 3, places: 3, shows: 2, form: 2 },
  { name: 'Moonshot', kind: 'wolf', style: 'closer', starts: 10, wins: 1, places: 2, shows: 1, form: 0 },
  { name: 'Big Tembo', kind: 'elephant', starts: 13, wins: 2, places: 2, shows: 1, form: -1 },
  { name: 'Trunk Call', kind: 'elephant', starts: 4, wins: 0, places: 1, shows: 1, form: 1 },
  { name: 'Ironclad', kind: 'beetle', starts: 24, wins: 3, places: 5, shows: 5, form: 0 },
  { name: 'Dung Ho', kind: 'beetle', style: 'stalker', starts: 11, wins: 1, places: 1, shows: 2, form: 1 },
  { name: 'Yellowjack', kind: 'wasp', starts: 18, wins: 4, places: 1, shows: 1, form: -1 },
  { name: 'Buzzkill', kind: 'wasp', starts: 6, wins: 1, places: 1, shows: 0, form: 0 },
  { name: 'Stingray', kind: 'scorpion', starts: 14, wins: 2, places: 2, shows: 3, form: 0 },
  { name: 'Sidewinder', kind: 'scorpion', style: 'midpack', starts: 9, wins: 1, places: 2, shows: 0, form: 2 },
  { name: 'Nevermore', kind: 'raven', starts: 20, wins: 4, places: 3, shows: 2, form: 1 },
  { name: 'Shiny', kind: 'raven', style: 'stalker', starts: 7, wins: 0, places: 2, shows: 1, form: -1 },
  // (the stable grown for the card of heats: five of every kind, so a heat of twenty of one realm can be found)
  { name: 'Bruin', kind: 'bear', style: 'stalker', starts: 8, wins: 1, places: 0, shows: 0, form: 2 },
  { name: 'Kodiak Kid', kind: 'bear', starts: 3, wins: 0, places: 0, shows: 0, form: 0 },
  { name: 'Big Hug', kind: 'bear', starts: 7, wins: 0, places: 0, shows: 1, form: 0 },
  { name: 'Wapiti', kind: 'elk', starts: 14, wins: 1, places: 1, shows: 0, form: 1 },
  { name: 'Antlered', kind: 'elk', starts: 12, wins: 1, places: 0, shows: 1, form: 2 },
  { name: 'Rutting', kind: 'elk', starts: 21, wins: 1, places: 3, shows: 3, form: -1 },
  { name: 'Dobbin', kind: 'horse', starts: 11, wins: 1, places: 1, shows: 0, form: 1 },
  { name: 'Gallant', kind: 'horse', starts: 5, wins: 0, places: 0, shows: 0, form: 1 },
  { name: 'Hayseed', kind: 'horse', style: 'closer', starts: 22, wins: 3, places: 2, shows: 2, form: 1 },
  { name: 'Tick Tock', kind: 'crocodile', starts: 28, wins: 0, places: 3, shows: 1, form: 1 },
  { name: 'Smiler', kind: 'crocodile', starts: 24, wins: 3, places: 4, shows: 0, form: -1 },
  { name: 'Log Jam', kind: 'crocodile', starts: 20, wins: 2, places: 1, shows: 0, form: 1 },
  { name: 'Eft', kind: 'newt', starts: 10, wins: 0, places: 1, shows: 1, form: -1 },
  { name: 'Wiggler', kind: 'newt', starts: 16, wins: 2, places: 1, shows: 0, form: 2 },
  { name: 'Spots', kind: 'newt', starts: 9, wins: 1, places: 1, shows: 0, form: 1 },
  { name: 'Carrion On', kind: 'vulture', style: 'midpack', starts: 16, wins: 2, places: 1, shows: 2, form: -1 },
  { name: 'Baldie', kind: 'vulture', style: 'closer', starts: 11, wins: 0, places: 0, shows: 0, form: 1 },
  { name: 'Circling', kind: 'vulture', starts: 8, wins: 0, places: 0, shows: 0, form: 1 },
  { name: 'Howler', kind: 'wolf', starts: 16, wins: 0, places: 1, shows: 1, form: 0 },
  { name: 'Lone Star', kind: 'wolf', style: 'midpack', starts: 19, wins: 1, places: 0, shows: 2, form: 0 },
  { name: 'Graymane', kind: 'wolf', style: 'closer', starts: 3, wins: 0, places: 0, shows: 0, form: 1 },
  { name: 'Jumbo Jet', kind: 'elephant', starts: 14, wins: 2, places: 2, shows: 1, form: 2 },
  { name: 'Memory', kind: 'elephant', starts: 23, wins: 3, places: 0, shows: 1, form: -2 },
  { name: 'Tusker', kind: 'elephant', starts: 6, wins: 0, places: 0, shows: 1, form: 2 },
  { name: 'Stag Night', kind: 'beetle', starts: 27, wins: 0, places: 4, shows: 4, form: -1 },
  { name: 'Scarab', kind: 'beetle', style: 'speed', starts: 15, wins: 0, places: 1, shows: 1, form: -1 },
  { name: 'Hardback', kind: 'beetle', starts: 9, wins: 0, places: 1, shows: 1, form: 0 },
  { name: 'Stinger', kind: 'wasp', style: 'speed', starts: 6, wins: 1, places: 0, shows: 1, form: 0 },
  { name: 'Hornet', kind: 'wasp', starts: 16, wins: 2, places: 1, shows: 1, form: 1 },
  { name: 'Jabby', kind: 'wasp', starts: 13, wins: 2, places: 2, shows: 2, form: -2 },
  { name: 'Pincer', kind: 'scorpion', style: 'stalker', starts: 14, wins: 0, places: 0, shows: 0, form: 0 },
  { name: 'Deathstalk', kind: 'scorpion', starts: 25, wins: 2, places: 1, shows: 2, form: 0 },
  { name: 'Tailspin', kind: 'scorpion', starts: 22, wins: 1, places: 1, shows: 2, form: 1 },
  { name: 'Corvus', kind: 'raven', starts: 6, wins: 1, places: 0, shows: 1, form: -2 },
  { name: 'Quoth', kind: 'raven', style: 'speed', starts: 29, wins: 0, places: 2, shows: 4, form: 1 },
  { name: 'Blackjack', kind: 'raven', style: 'stalker', starts: 18, wins: 2, places: 3, shows: 0, form: 2 },
  { name: 'Stilts', kind: 'heron', starts: 11, wins: 1, places: 0, shows: 0, form: 0 },
  { name: 'Grey Lady', kind: 'heron', style: 'midpack', starts: 11, wins: 0, places: 0, shows: 0, form: 2 },
  { name: 'Wader', kind: 'heron', starts: 6, wins: 0, places: 1, shows: 1, form: -1 },
  { name: 'Fishhook', kind: 'heron', starts: 8, wins: 0, places: 1, shows: 0, form: -1 },
  { name: 'Longshank', kind: 'heron', starts: 16, wins: 0, places: 0, shows: 0, form: 1 },
  { name: 'Lampshade', kind: 'moth', starts: 3, wins: 0, places: 0, shows: 0, form: 1 },
  { name: 'Dusty', kind: 'moth', starts: 9, wins: 0, places: 0, shows: 1, form: 1 },
  { name: 'Night Owl', kind: 'moth', starts: 20, wins: 0, places: 3, shows: 0, form: 0 },
  { name: 'Flutter', kind: 'moth', style: 'stalker', starts: 8, wins: 0, places: 1, shows: 0, form: 1 },
  { name: 'Gaslight', kind: 'moth', starts: 20, wins: 3, places: 0, shows: 3, form: 0 },
  { name: 'Honker', kind: 'goose', starts: 10, wins: 0, places: 0, shows: 0, form: 0 },
  { name: 'Gander', kind: 'goose', style: 'stalker', starts: 30, wins: 5, places: 0, shows: 3, form: 0 },
  { name: 'Gold Egg', kind: 'goose', starts: 5, wins: 0, places: 0, shows: 0, form: 0 },
  { name: 'Wild Goose', kind: 'goose', style: 'stalker', starts: 18, wins: 2, places: 3, shows: 0, form: 1 },
  { name: 'Gaggle', kind: 'goose', style: 'midpack', starts: 12, wins: 2, places: 0, shows: 0, form: -2 },
  { name: 'Croaker', kind: 'frog', starts: 4, wins: 0, places: 0, shows: 0, form: 0 },
  { name: 'Leapfrog', kind: 'frog', starts: 25, wins: 3, places: 1, shows: 0, form: 0 },
  { name: 'Lily Pad', kind: 'frog', starts: 28, wins: 0, places: 0, shows: 2, form: -1 },
  { name: 'Ribbit', kind: 'frog', starts: 16, wins: 2, places: 2, shows: 0, form: -2 },
  { name: 'Tadpole', kind: 'frog', starts: 17, wins: 2, places: 2, shows: 1, form: -1 },
  { name: 'Slick', kind: 'otter', starts: 3, wins: 0, places: 0, shows: 0, form: -1 },
  { name: 'Riverdog', kind: 'otter', style: 'stalker', starts: 28, wins: 1, places: 0, shows: 2, form: -1 },
  { name: 'Whiskers', kind: 'otter', starts: 23, wins: 1, places: 3, shows: 3, form: -2 },
  { name: 'Holt', kind: 'otter', starts: 21, wins: 3, places: 1, shows: 1, form: -1 },
  { name: 'Sealskin', kind: 'otter', starts: 15, wins: 1, places: 1, shows: 2, form: 0 },
  { name: 'Big Mouth', kind: 'hippo', starts: 29, wins: 0, places: 4, shows: 3, form: 1 },
  { name: 'Wallow', kind: 'hippo', starts: 28, wins: 4, places: 3, shows: 3, form: -1 },
  { name: 'Hungry Hip', kind: 'hippo', starts: 23, wins: 3, places: 3, shows: 2, form: 1 },
  { name: 'Tubby', kind: 'hippo', starts: 24, wins: 2, places: 3, shows: 2, form: 0 },
  { name: 'Riverhorse', kind: 'hippo', starts: 12, wins: 0, places: 0, shows: 2, form: 1 },
  { name: 'Shellshock', kind: 'turtle', starts: 21, wins: 3, places: 0, shows: 3, form: 0 },
  { name: 'Slowpoke', kind: 'turtle', starts: 9, wins: 1, places: 1, shows: 1, form: 1 },
  { name: 'Snapper', kind: 'turtle', starts: 3, wins: 0, places: 0, shows: 0, form: 0 },
  { name: 'Hare Today', kind: 'turtle', starts: 30, wins: 0, places: 2, shows: 2, form: 0 },
  { name: 'Old Tom', kind: 'turtle', style: 'stalker', starts: 15, wins: 0, places: 2, shows: 1, form: -1 },
  { name: 'Humphrey', kind: 'camel', starts: 23, wins: 0, places: 1, shows: 1, form: -2 },
  { name: 'Dromedary', kind: 'camel', starts: 23, wins: 3, places: 3, shows: 0, form: 0 },
  { name: 'Two Humps', kind: 'camel', style: 'stalker', starts: 17, wins: 0, places: 2, shows: 2, form: 1 },
  { name: 'Spitfire', kind: 'camel', starts: 26, wins: 0, places: 4, shows: 3, form: 0 },
  { name: 'Oasis', kind: 'camel', starts: 18, wins: 0, places: 0, shows: 2, form: 1 },
];
export const styleOf = (b) => b.style || KINDS[b.kind].style;
