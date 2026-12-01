// Beast Racing's jockeys (docs/BEASTRACE.md, BJ-1): 24 of them, two to each of the twelve animals everyone in the
// building is. Small people in cap, silks and boots. Each with a career before the House started keeping count (run.js
// adds every ride since, kept in this browser). No dependencies.
//
// name: 9 letters at most; nerve (hidden: not on screen, not in the odds; 0 … 1): a jockey with nerve goes for the gap
// on the rail, sets up the next move sooner, asks earlier and reads a little better, and pays in checks, bumps and a
// tank spent sooner; rides, wins: the career.
export const JOCKEYS = [
  { name: 'Hooter', animal: 'owl', nerve: 0.35, rides: 212, wins: 31 },
  { name: 'Nightjar', animal: 'owl', nerve: 0.8, rides: 64, wins: 9 },
  { name: 'Trotter', animal: 'hog', nerve: 0.6, rides: 180, wins: 22 },
  { name: 'Short Rib', animal: 'hog', nerve: 0.25, rides: 41, wins: 3 },
  { name: 'Vixen', animal: 'fox', nerve: 0.9, rides: 155, wins: 27 },
  { name: 'Brush', animal: 'fox', nerve: 0.5, rides: 88, wins: 11 },
  { name: 'Pismire', animal: 'ant', nerve: 0.15, rides: 240, wins: 26 },
  { name: 'Six Legs', animal: 'ant', nerve: 0.7, rides: 37, wins: 5 },
  { name: 'Shaggy', animal: 'yak', nerve: 0.4, rides: 199, wins: 24 },
  { name: 'Grunt', animal: 'yak', nerve: 0.65, rides: 52, wins: 6 },
  { name: 'Strider', animal: 'emu', nerve: 0.85, rides: 131, wins: 20 },
  { name: 'Longneck', animal: 'emu', nerve: 0.3, rides: 77, wins: 8 },
  { name: 'Pale Hand', animal: 'olm', nerve: 0.2, rides: 96, wins: 10 },
  { name: 'Cavern', animal: 'olm', nerve: 0.55, rides: 28, wins: 3 },
  { name: 'Slim', animal: 'eel', nerve: 0.75, rides: 168, wins: 25 },
  { name: 'Jolt', animal: 'eel', nerve: 0.95, rides: 45, wins: 8 },
  { name: 'Gill', animal: 'cod', nerve: 0.45, rides: 203, wins: 23 },
  { name: 'Battered', animal: 'cod', nerve: 0.1, rides: 59, wins: 4 },
  { name: 'Flit', animal: 'bat', nerve: 0.6, rides: 112, wins: 14 },
  { name: 'Upside', animal: 'bat', nerve: 0.35, rides: 33, wins: 3 },
  { name: 'Fang', animal: 'asp', nerve: 0.8, rides: 147, wins: 21 },
  { name: 'Sidle', animal: 'asp', nerve: 0.5, rides: 70, wins: 8 },
  { name: 'Zip', animal: 'fly', nerve: 0.7, rides: 124, wins: 15 },
  { name: 'Bottle', animal: 'fly', nerve: 0.25, rides: 39, wins: 4 },
];
// The silks, one set a post position (the number on the saddle cloth): no two alike. body: the jacket's tone
// ('white', 'hint', 'ever', 'shade', 'black'); pattern; accent: the pattern's tone; the cap is the accent.
export const SILK_PATTERNS = ['hoops', 'sash', 'stars', 'quarters', 'checks', 'diamond', 'chevrons', 'halves'];
export const SILKS = [
  { body: 'white', pattern: 'hoops', accent: 'shade' }, { body: 'black', pattern: 'sash', accent: 'white' }, { body: 'hint', pattern: 'stars', accent: 'black' },
  { body: 'shade', pattern: 'quarters', accent: 'white' }, { body: 'white', pattern: 'checks', accent: 'black' }, { body: 'ever', pattern: 'diamond', accent: 'white' },
  { body: 'black', pattern: 'chevrons', accent: 'hint' }, { body: 'white', pattern: 'halves', accent: 'ever' }, { body: 'shade', pattern: 'hoops', accent: 'hint' },
  { body: 'hint', pattern: 'sash', accent: 'shade' }, { body: 'white', pattern: 'diamond', accent: 'black' }, { body: 'black', pattern: 'stars', accent: 'white' },
];
