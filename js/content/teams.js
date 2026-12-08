// Kickball's teams (docs/KICKBALL.md, KC-1). Twelve teams, each with a name, a three-letter code for the score bar, a
// uniform in the six tones, a nine in kicking order, two relief rollers, a manager and two base coaches, and a record
// from before the House started keeping count (run.js adds every match since, the league's and the ones on your TVs).
// Everyone is one of the twelve animals everyone in the building is, and a team mixes them.
//
// kit: { shirt: 'light' | 'dark', pattern: one of clubs.js's KIT_PATTERNS }; w, l: matches won and lost; gf, ga: runs
// for and against; form: how the team comes in (−2 … +2).
// The nine, in kicking order: 1–2 the volume kickers (quick, get on base), 3–5 the boopers (swing for the fence), 6–9
// the rest, the roller ninth. Where each plays in the field is the team's own (fieldOf), within what suits them: the
// quick ones up the middle (centre field, shortstop, second) or in left; the boopers at the corners (first, third, left,
// right) or catching; the rest wherever is left. ORDER is the first team's, and the list of the nine positions. Each { name (10 letters at most), num, animal,
// pos, foot ('R' | 'L': a right-footer pulls to left field), spd (0 … 1, on the bases and to a ball), arm (0 … 1, how
// fast a throw goes), pow (0 … 1, how far a square kick carries), and from kbskills.js: str, agi, tec, hands, eye and sk
// (PAST in each of Kickball's nine skills, docs/MATCHUPS.md) }. pen: the two relief rollers, the same.
import { ANIMALS } from './packers.js';
import { kbPlayer } from './kbskills.js';

export const ORDER = ['CF', 'SS', '1B', 'LF', '3B', 'RF', '2B', 'C', 'R'];
const NUMS = [1, 7, 24, 44, 5, 21, 4, 8, 17, 31, 39];
const SPD = [0.95, 0.85, 0.35, 0.45, 0.4, 0.6, 0.65, 0.3, 0.5, 0.5, 0.5], POW = [0.25, 0.35, 0.9, 1, 0.85, 0.5, 0.4, 0.45, 0.3, 0.3, 0.3];
const ARM = { CF: 0.75, SS: 0.85, '1B': 0.45, LF: 0.65, '3B': 0.8, RF: 0.85, '2B': 0.6, C: 0.7, R: 0.6 };
const NINES = [
  'Bunt Hopp Slade Marsh Tibb Corky Dell Rusk Pim Wobb Yule',
  'Skid Lunt Garth Moxie Pell Trask Odom Fitch Bray Nubb Sills',
  'Dash Reno Clutch Boone Stott Latch Wick Gump Farr Toll Embry',
  'Zip Hale Brawn Kidd Sorley Mills Opie Thorn Cobb Reeve Lusk',
  'Jolt Vann Brick Tully Hobbs Sedge Arlo Pitt Crane Dobb Musk',
  'Nip Starr Hefty Lodge Burr Finch Gable Tuck Rowe Spratt Ince',
  'Flit Dray Slugg Pryce Motte Wynn Holm Bard Keel Tripp Oxley',
  'Whiz Coyle Stout Ames Durr Platt Bligh Nance Shaw Gott Ruddy',
  'Scoot Kerr Mauler Vance Tarn Heck Lyme Birk Olney Fenn Jupp',
  'Dart Hume Bruiser Slate Corbin Wace Trent Pugh Mabb Noyes Elk',
  'Zoom Tate Thump Garrow Lisle Peck Dunmore Hyde Bock Stane Ogg',
  'Fleet Rudge Wallop Kell Marr Sand Toomey Arch Dibble Voss Quist',
];
const frac = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const QUICK = ['CF', 'SS', '2B', 'LF'], BIG = ['1B', '3B', 'LF', 'RF', 'C'];
// the positions of a team's nine, by kicking spot
function fieldOf(k) {
  if (!k) return ORDER;
  const left = new Set(ORDER.slice(0, 8)), out = [], take = (pool, n) => { const c = pool.filter((x) => left.has(x)), x = c[Math.floor(frac(k * 53 + n * 29) * c.length)]; left.delete(x); out.push(x); };
  for (let n = 0; n < 8; n++) take(n < 2 ? QUICK : n < 5 ? BIG : [...left], n);
  return [...out, 'R'];
}
const team = (k, name, code, shirt, pattern, w, l, gf, ga, form) => {
  const field = fieldOf(k);
  const all = NINES[k].split(' ').map((n, i) => ({
    name: n, num: NUMS[i], animal: ANIMALS[(k * 7 + i * 5 + 3) % ANIMALS.length], pos: i < 9 ? field[i] : 'R', foot: frac(k * 31 + i * 7) < 0.22 ? 'L' : 'R',
    spd: Math.round((SPD[i] + (frac(k * 13 + i) - 0.5) * 0.2) * 100) / 100, arm: Math.round((ARM[i < 9 ? field[i] : 'R'] + (frac(k * 17 + i * 3) - 0.5) * 0.2) * 100) / 100, pow: Math.round((POW[i] + (frac(k * 19 + i * 5) - 0.5) * 0.2) * 100) / 100,
  }));
  // (each on the matchup engine: a body and PAST in every skill, kbskills.js)
  all.forEach((p, i) => { all[i] = kbPlayer(p, k * 31 + i); });
  return { name, code, kit: { shirt, pattern }, w, l, gf, ga, form, squad: all.slice(0, 9), pen: all.slice(9), manager: ANIMALS[(k * 5 + 1) % ANIMALS.length], coaches: [ANIMALS[(k * 3 + 4) % ANIMALS.length], ANIMALS[(k * 11 + 8) % ANIMALS.length]] };
};
export const TEAMS = [
  team(0, 'Burien Pips', 'BUR', 'light', 'plain', 13, 9, 118, 97, 1),
  team(1, 'Paradise Sharks', 'PAR', 'dark', 'stripes', 15, 7, 131, 92, 2),
  team(2, 'Basement Boxcars', 'BAS', 'dark', 'plain', 8, 14, 88, 121, -1),
  team(3, 'Haven High Rollers', 'HAV', 'light', 'hoops', 12, 10, 109, 104, 0),
  team(4, 'Royal Antes', 'ROY', 'light', 'halves', 14, 8, 122, 99, 1),
  team(5, 'Alley Rascals', 'ALL', 'dark', 'sash', 7, 15, 84, 127, -2),
  team(6, 'Lunar Markers', 'LUN', 'dark', 'hoops', 11, 11, 103, 105, 0),
  team(7, 'Molten Hustlers', 'MOL', 'light', 'stripes', 10, 12, 98, 110, -1),
  team(8, 'Felt Boogeys', 'FEL', 'dark', 'halves', 16, 6, 127, 86, 1),
  team(9, 'Satin Snake Eyes', 'SAT', 'light', 'sash', 9, 13, 91, 115, -1),
  team(10, 'Polar Pit Bosses', 'POL', 'light', 'plain', 11, 11, 106, 108, 0),
  team(11, 'Urban Rollers', 'URB', 'dark', 'plain', 12, 10, 111, 102, 1),
];
