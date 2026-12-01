// Globall's clubs (docs/GLOBALL.md, GC-1). Twelve clubs, each with a name, a three-letter code for the broadcast bar,
// a kit in the six tones, a squad of eleven and a record from before the House started keeping count (run.js adds
// every match since, the league's and the ones on your TVs). Every player is one of the twelve animals everyone in the
// building is, and a squad mixes them.
//
// kit: { shirt: 'light' | 'dark', pattern: one of KIT_PATTERNS }; w, l: matches won and lost (every match is settled,
// on penalties if it has to be); gf, ga: goals for and against; form: how the club comes in (−2 … +2).
// formation: the club's own (one of FORMATIONS in sport/globall.js: defenders-midfielders-forwards), played every match.
// The squad, in formation order (the goalkeeper, then the defenders, the midfielders and the forwards, as many of each as
// the club's formation has): each { name (10 letters at most), num, animal }.
import { ANIMALS } from './packers.js';

export const KIT_PATTERNS = ['plain', 'stripes', 'hoops', 'halves', 'sash'];
const NUMS = [1, 2, 4, 5, 3, 7, 6, 8, 11, 9, 10];
const SQUADS = [
  'Felt Grip Ladd Cusp Dunk Vane Brisk Noll Orr Tash Zeal',
  'Pike Amble Corr Druce Ewer Fenn Gage Holt Ivo Jory Kell',
  'Lark Mott Nabb Oake Penn Quill Rook Sable Tamm Udo Voss',
  'Wren Yell Zane Abel Birch Cole Dace Eddo Ferro Gunn Hale',
  'Iles Jett Knox Lyle Moss Nye Odd Pratt Quin Rudd Shay',
  'Tove Ury Vick Wade Yates Zorn Ash Bede Crum Dunn Esk',
  'Fogg Glee Hask Irby Jude Kipp Lowe Marr Nash Oslo Pyke',
  'Quay Roan Snow Teal Umber Vail Wolde Yarr Zeke Abbo Bix',
  'Cray Dorn Elm Fisk Gill Hume Inge Jacks Kirk Lamb Mace',
  'Nell Orme Pask Quade Ridd Sorr Tuck Ulf Vent Wick Yeo',
  'Zuck Arno Bay Cuff Dibb Ebb Fyfe Grove Hoad Itch Jinx',
  'Kemp Loft Mudd Nock Oddy Pell Quirk Roost Spry Tull Voke',
];
const club = (k, name, code, formation, shirt, pattern, w, l, gf, ga, form) => ({
  name, code, formation, kit: { shirt, pattern }, w, l, gf, ga, form,
  squad: SQUADS[k].split(' ').map((n, i) => ({ name: n, num: NUMS[i], animal: ANIMALS[(k * 5 + i * 7) % ANIMALS.length] })),
});
export const CLUBS = [
  club(0, 'Burien Boogeys', 'BUR', '4-4-2', 'light', 'stripes', 14, 8, 41, 30, 1),
  club(1, 'Paradise Rollers', 'PAR', '4-3-3', 'dark', 'plain', 16, 6, 44, 24, 2),
  club(2, 'Basement Hustlers', 'BAS', '5-2-3', 'dark', 'hoops', 9, 13, 27, 38, -1),
  club(3, 'Haven Rascals', 'HAV', '3-5-2', 'light', 'plain', 11, 11, 33, 33, 0),
  club(4, 'Royal Sharks', 'ROY', '3-4-3', 'light', 'sash', 13, 9, 36, 29, 1),
  club(5, 'Alley Pips', 'ALL', '5-3-2', 'dark', 'stripes', 7, 15, 22, 43, -2),
  club(6, 'Lunar Snake Eyes', 'LUN', '3-3-4', 'dark', 'halves', 12, 10, 35, 31, 0),
  club(7, 'Molten Boxcars', 'MOL', '4-2-4', 'light', 'hoops', 10, 12, 30, 34, -1),
  club(8, 'Felt High Rollers', 'FEL', '4-3-3', 'dark', 'sash', 15, 7, 39, 25, 1),
  club(9, 'Satin Antes', 'SAT', '5-3-2', 'light', 'halves', 8, 14, 25, 40, -1),
  club(10, 'Polar Markers', 'POL', '4-4-2', 'light', 'plain', 11, 11, 31, 32, 0),
  club(11, 'Urban Pit Bosses', 'URB', '3-5-2', 'dark', 'plain', 12, 10, 34, 30, 1),
];
