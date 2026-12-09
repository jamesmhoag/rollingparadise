// Kickball's teams (docs/KICKBALL.md, KC-1). Twenty-four teams, each a place and its mascot (an animal, side on, drawn
// in its mark: gridlogos.js, the same mark builder as Grid Iron's; no place one of Grid Iron's), a three-letter code for
// the score bar, a uniform in the six tones, a nine in kicking order, two relief rollers, a manager and two base
// coaches, and last season's record (run.js adds every match since, the league's and the ones on your TVs).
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
import { nameable } from './clubnames.js';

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
  'Spry Benn Hulk Corrie Abel Prowse Lark Nobb Tighe Wex Ulm',
  'Hustle Dyer Basher Mott Penn Royle Crisp Hask Fogg Sallow Vint',
  'Bolt Quill Maul Rennie Dace Hollis Brede Gilt Moss Pike Yarrow',
  'Swift Lowe Clobber Esk Fane Tibbs Rook Carr Dunn Ollie Pruitt',
  'Zing Croft Bash Weller Hart Ibbs Lund Mire Frew Gaunt Sully',
  'Rush Pope Bulk Nairn Stoke Ware Elm Cragg Lodd Bisk Tamm',
  'Snap Ferris Burly Dowd Kemp Larch Nye Orme Quaid Rigg Sorrel',
  'Pep Hogg Smash Ivers Joll Kane Leek Mudd Nolan Platts Rex',
  'Flash Brice Tank Coker Drum Ebb Fitt Gale Hurd Iles Jex',
  'Quick Lyle Stomp Mabe Nock Odd Purl Quell Raff Slee Tew',
  'Jet Ussher Boom Vail Wray Yeo Zell Abb Bodd Cull Dent',
  'Skip Eade Thud Fyfe Goss Hobbes Inch Jagg Kitt Lumm Mace',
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
const team = (k, name, code, shirt, pattern, w, l, gf, ga, form, mascot) => {
  const field = fieldOf(k);
  const all = NINES[k].split(' ').map((n, i) => ({
    name: n, num: NUMS[i], animal: ANIMALS[(k * 7 + i * 5 + 3) % ANIMALS.length], pos: i < 9 ? field[i] : 'R', foot: frac(k * 31 + i * 7) < 0.22 ? 'L' : 'R',
    spd: Math.round((SPD[i] + (frac(k * 13 + i) - 0.5) * 0.2) * 100) / 100, arm: Math.round((ARM[i < 9 ? field[i] : 'R'] + (frac(k * 17 + i * 3) - 0.5) * 0.2) * 100) / 100, pow: Math.round((POW[i] + (frac(k * 19 + i * 5) - 0.5) * 0.2) * 100) / 100,
  }));
  // (each on the matchup engine: a body and PAST in every skill, kbskills.js)
  all.forEach((p, i) => { all[i] = kbPlayer(p, k * 31 + i); });
  return { name, code, mascot, kit: { shirt, pattern }, w, l, gf, ga, form, squad: all.slice(0, 9), pen: all.slice(9), manager: ANIMALS[(k * 5 + 1) % ANIMALS.length], coaches: [ANIMALS[(k * 3 + 4) % ANIMALS.length], ANIMALS[(k * 11 + 8) % ANIMALS.length]] };
};
// (last season: a hundred games each)
export const TEAMS = [
  team(0, 'Burien Anteaters', 'BRN', 'light', 'plain', 58, 42, 752, 608, 2, 'anteater'),
  team(1, 'Haven Beavers', 'HAV', 'dark', 'stripes', 61, 39, 816, 594, 2, 'beaver'),
  team(2, 'Royal Lions', 'ROY', 'dark', 'plain', 44, 56, 660, 760, -2, 'lion'),
  team(3, 'Alley Badgers', 'ALY', 'dark', 'sash', 49, 51, 702, 728, 0, 'badger'),
  team(4, 'Lunar Roosters', 'LUN', 'light', 'hoops', 53, 47, 735, 665, 1, 'rooster'),
  team(5, 'Molten Flamingos', 'MOL', 'light', 'stripes', 47, 53, 678, 732, -1, 'flamingo'),
  team(6, 'Felt Tortoises', 'FLT', 'dark', 'halves', 55, 45, 747, 673, 1, 'tortoise'),
  team(7, 'Satin Squirrels', 'SAT', 'light', 'sash', 42, 58, 627, 763, -2, 'squirrel'),
  team(8, 'Polar Penguins', 'POL', 'light', 'plain', 51, 49, 705, 695, 0, 'penguin'),
  team(9, 'Urban Pandas', 'URB', 'dark', 'plain', 50, 50, 693, 717, 0, 'panda'),
  team(10, 'Basement Hedgehogs', 'BAS', 'dark', 'hoops', 46, 54, 654, 726, -1, 'hedgehog'),
  team(11, 'Jackpot Tigers', 'JAK', 'dark', 'stripes', 57, 43, 750, 640, 2, 'tiger'),
  team(12, 'Rooftop Armadillos', 'ROO', 'light', 'halves', 52, 48, 702, 698, 0, 'armadillo'),
  team(13, 'Midway Toucans', 'MID', 'light', 'stripes', 48, 52, 663, 707, 0, 'toucan'),
  team(14, 'Arcade Octopuses', 'ARC', 'dark', 'halves', 54, 46, 754, 666, 1, 'octopus'),
  team(15, 'Lantern Porcupines', 'LAN', 'light', 'plain', 45, 55, 670, 760, -1, 'porcupine'),
  team(16, 'Riverboat Otters', 'RIV', 'light', 'sash', 56, 44, 766, 634, 2, 'otter'),
  team(17, 'Backlot Sloths', 'BAK', 'dark', 'plain', 43, 57, 646, 764, -2, 'sloth'),
  team(18, 'Ballroom Hummingbirds', 'BAL', 'dark', 'hoops', 50, 50, 706, 714, 0, 'hummingbird'),
  team(19, 'Boulevard Koalas', 'BLV', 'light', 'halves', 47, 53, 676, 714, -1, 'koala'),
  team(20, 'Orchard Snails', 'ORC', 'dark', 'stripes', 49, 51, 691, 709, 0, 'snail'),
  team(21, 'Chrome Dolphins', 'CHR', 'light', 'hoops', 53, 47, 724, 686, 1, 'dolphin'),
  team(22, 'Gaslight Crabs', 'GAS', 'dark', 'sash', 44, 56, 640, 740, -2, 'crab'),
  team(23, 'Cobble Mammoths', 'COB', 'dark', 'halves', 46, 54, 655, 719, -1, 'mammoth'),
];
TEAMS.forEach(nameable); // (a team's place and name as Build mode has them: clubnames.js)
