// Beast Racing's steeds (docs/BEASTRACE.md, Stage 14): twelve kinds of beast, and a stable of 24, two to a kind. A
// Derby's field is one of each kind; the other twelve run the undercard. Each beast has a career before the House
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
  bear: { plan: 'four', build: 'heavy', coat: 'shade', style: 'speed', brk: 0.3, away: 1.15, early: 0.01, tank: 0.97, solid: 1, base: 1.0007 },
  elk: { plan: 'four', build: 'middle', coat: 'ever', style: 'stalker', straights: 0.004, turns: -0.005, base: 0.9996 },
  horse: { plan: 'four', build: 'middle', coat: 'mid', style: 'stalker', base: 1.0014 },
  crocodile: { plan: 'sprawl', build: 'heavy', coat: 'mid', style: 'speed', brk: 0.25, away: 1.2, kick: -0.01, tank: 1.01, wet: 0.0015, shade: 0.5, dust: 1, base: 0.9971 },
  newt: { plan: 'sprawl', build: 'light', coat: 'hint', style: 'closer', brk: -0.2, wet: 0.002, rail: 0.15, dust: 1, kick: 0.004, base: 0.9995 },
  vulture: { plan: 'wing', build: 'middle', coat: 'shade', style: 'closer', brk: -0.3, away: 0.8, flier: 1, wind: 1, glide: 0.1, cover: 0.5, kick: 0.006, base: 1.0032 },
  wolf: { plan: 'four', build: 'middle', coat: 'hint', style: 'stalker', cover: 1.6, pack: 0.01, lone: 0.08, base: 0.9986 },
  elephant: { plan: 'four', build: 'heavy', coat: 'hint', style: 'midpack', brk: -0.2, away: 0.7, firm: 0.5, bear: 0.04, solid: 1, tank: 1.02, base: 1.0044 },
  beetle: { plan: 'legs', legs: 6, build: 'heavy', coat: 'shade', style: 'midpack', tank: 1.04, kick: -0.012, dust: 1, solid: 1, base: 0.9984 },
  wasp: { plan: 'wing', build: 'light', coat: 'white', style: 'speed', brk: 0.1, early: 0.015, tank: 0.97, flier: 1, wind: 1.5, beside: 0.1, base: 0.9999 },
  scorpion: { plan: 'legs', legs: 8, build: 'middle', coat: 'ever', style: 'stalker', sidle: 1, base: 0.9991 },
  raven: { plan: 'wing', build: 'light', coat: 'shade', style: 'closer', flier: 1, wind: 1, read: 0.08, kick: 0.004, base: 0.9987 },
};
export const KIND_IDS = Object.keys(KINDS);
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
];
export const styleOf = (b) => b.style || KINDS[b.kind].style;
