// Globall's clubs (docs/GLOBALL.md, GC-1, GC-5). The home league's sixteen clubs, each with a name, a three-letter code for the broadcast bar,
// a kit in the six tones, a squad of eleven and a record from before the House started keeping count (run.js adds
// every match since, the league's and the ones on your TVs). Every player is one of the twelve animals everyone in the
// building is, and a squad mixes them.
//
// kit: { shirt: 'light' | 'dark', pattern: one of KIT_PATTERNS }; w, l: matches won and lost (every match is settled,
// on penalties if it has to be); gf, ga: goals for and against; form: how the club comes in (−2 … +2).
// formation: the club's own (one of FORMATIONS in sport/globall.js: defenders-midfielders-forwards), played every match.
// The squad, in formation order (the goalkeeper, then the defenders, the midfielders and the forwards, as many of each as
// the club's formation has), then the bench (BENCH: a goalkeeper, a defender, two midfielders and a forward, who come on
// for tired players, GL-1): each { name (10 letters at most), num, animal, pos ('GK' | 'DF' | 'MF' | 'FW') }.
// The record (w, l, gf, ga, home and road) is the season the league played before the House kept count, played out
// match by match (content/season0.js, tools/season0.mjs), so it agrees with every player's numbers from it.
import { nameable } from './clubnames.js';
const MULTI = ['Snake Eyes', 'High Rollers', 'Pit Bosses'];
import { ANIMALS } from './packers.js';
import { SEASON0 } from './season0.js';
import { glPlayer } from './glskills.js';
import { abroadClubs, posOf } from './abroad.js';

export { KIT_PATTERNS } from './kits.js'; // (the patterns a kit can have: kits.js)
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
  'Alder Brill Cobb Deane Elwy Frome Grig Hythe Ivell Jago Keld',
  'Lemm Mardy Noake Oxley Pruitt Quarr Rennie Sallow Tiler Unwin Vasey',
  'Wardle Yelf Zinn Ansty Bulmer Cotes Dimsey Eyre Fagg Gamm Hodd',
  'Isom Jebb Kibble Lusby Medd Nutt Oram Pargo Quint Rayne Sumpt',
];
// each club's bench, in BENCH's order
export const BENCH = ['GK', 'DF', 'MF', 'MF', 'FW'];
const BENCHES = [
  'Hobb Raff Stile Kerr Banjo', 'Lumm Prow Oxer Dale Fitch', 'Wyld Bram Cask Nuth Rigg', 'Iver Moll Tarn Plum Gaff',
  'Thew Sedge Corm Lusk Drey', 'Nabbs Quell Rusk Ord Ferne', 'Gorse Hilt Muir Pock Stee', 'Brack Tolly Wisp Coyle Mabb',
  'Ruff Dunt Selby Thorn Orrin', 'Pim Gully Strum Brae Kibb', 'Vosk Leat Hamm Crisp Tibb', 'Sowe Yarrow Fell Dimm Brock',
  'Tullo Ewart Crake Penny Swale', 'Hobbs Lyme Garth Ovey Pritt', 'Cundy Mossop Rookes Telfer Yaxe', 'Bebb Fitton Gosse Ruddle Wimp',
];
const BENCH_NUMS = [[12, 13], [14, 15], [16, 17, 18], [19, 20, 21], [22, 23, 24]];
const club = (k, name, code, formation, shirt, pattern, form) => ({
  name, code, formation, kit: { shirt, pattern }, ...(SEASON0.clubs[name] || { w: 0, l: 0, gf: 0, ga: 0 }), form,
  squad: [...SQUADS[k].split(' ').map((n, i) => ({ name: n, num: NUMS[i], animal: ANIMALS[(k * 5 + i * 7) % ANIMALS.length], pos: posOf(formation, i) })),
    ...BENCHES[k].split(' ').map((n, j) => ({ name: n, num: BENCH_NUMS[j][(k + j) % BENCH_NUMS[j].length], animal: ANIMALS[(k * 5 + (11 + j) * 7 + 3) % ANIMALS.length], pos: BENCH[j] }))],
});
export const CLUBS = [
  club(0, 'Burien Boogeys', 'BUR', '4-4-2', 'light', 'stripes', 1),
  club(1, 'Paradise Rollers', 'PAR', '4-3-3', 'dark', 'plain', 2),
  club(2, 'Basement Hustlers', 'BAS', '5-2-3', 'dark', 'hoops', -1),
  club(3, 'Haven Rascals', 'HAV', '3-5-2', 'light', 'plain', 0),
  club(4, 'Royal Sharks', 'ROY', '3-4-3', 'light', 'sash', 1),
  club(5, 'Alley Pips', 'ALL', '5-3-2', 'dark', 'stripes', -2),
  club(6, 'Lunar Snake Eyes', 'LUN', '3-3-4', 'dark', 'halves', 0),
  club(7, 'Molten Boxcars', 'MOL', '4-2-4', 'light', 'hoops', -1),
  club(8, 'Felt High Rollers', 'FEL', '4-3-3', 'dark', 'sash', 1),
  club(9, 'Satin Antes', 'SAT', '5-3-2', 'light', 'halves', -1),
  club(10, 'Polar Markers', 'POL', '4-4-2', 'light', 'plain', 0),
  club(11, 'Urban Pit Bosses', 'URB', '3-5-2', 'dark', 'plain', 1),
  // (GC-5, 10 December: four more, so the league is sixteen)
  club(12, 'Velvet Croupiers', 'VEL', '4-3-3', 'light', 'hoops', 0),
  club(13, 'Neon Jackpots', 'NEO', '4-4-2', 'dark', 'halves', 0),
  club(14, 'Harbor Dealers', 'HAR', '4-2-4', 'light', 'sash', 0),
  club(15, 'Copper Chips', 'COP', '3-4-3', 'dark', 'stripes', 0),
];
const MASCOT = { BUR:'ghost',PAR:'dice',BAS:'pool',HAV:'mask',ROY:'shark',ALL:'pips',LUN:'snakeeyes',MOL:'boxcars',FEL:'tophat',SAT:'chip',POL:'marker',URB:'eye',VEL:'rake',NEO:'slot',HAR:'cards',COP:'stack' }; // (each club's symbol: the House's own things, logoart.js th.*)
CLUBS.forEach((c) => { c.mascot = `th.${MASCOT[c.code]}`; c.league = 0; });
// GC-5 the forty-eight clubs abroad after the home sixteen (content/abroad.js), each with its league (1 … 3)
CLUBS.push(...abroadClubs(new Set(CLUBS.map((c) => c.code)), new Set(CLUBS.flatMap((c) => c.squad.map((p) => p.name)))));
// the clubs of a league (0 the home league), and the home league's own
export const leagueClubs = (k) => CLUBS.filter((c) => c.league === k);
export const HOME_CLUBS = leagueClubs(0);
CLUBS.forEach((c) => nameable(c, { prefix: 'GL_', nick: MULTI.find((m) => c.name.endsWith(` ${m}`)) }));
// GE-1 every player's PAST in Globall's ten skills (content/glskills.js), from his place, his kind and his own spread
CLUBS.forEach((c, k) => { c.squad = c.squad.map((p, i) => glPlayer(p, k * 31 + i)); }); // (place, name and code as Build mode has them: clubnames.js)
