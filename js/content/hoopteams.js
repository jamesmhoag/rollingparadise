// DribbleHoops' teams (docs/DRIBBLEHOOPS.md, DC-1). Twelve teams of their own, each with a name, a three-letter code
// for the score bar, a uniform in the six tones, a squad of ten (a starting five, one in each position, and a backup
// for each), a coach, its own way of playing, and a record from before the House started keeping count (run.js adds
// every match since, the league's and the ones on your TVs). Everyone is one of the twelve animals everyone in the
// building is, and a squad mixes them. Height is the player's, not the animal's.
//
// kit: { shirt: 'light' | 'dark', pattern: one of clubs.js's KIT_PATTERNS }; w, l: matches won and lost; gf, ga: points
// for and against; form: how the team comes in (−2 … +2).
// The way it plays (DC-3): def ('man' | 'zone'), press (where it likes to pick the ball up: 'half' | 'sit'; full court is
// for a side behind late), plays (how much it leans on each: screen, give and go, loop, triangle, the wing's cut), crash (0 … 1: how hard it goes for offensive
// rebounds against getting back), pace (0 … 1: how early in the shot clock it will take a fair shot).
// A player: { name (10 letters at most), num, animal, pos, ft (height in feet), and 0 … 1 each: hops, spd, handle,
// pass, close, mid, three (shooting from each range), fts (the free throw), hands (steals and tips), reb, stam }.
import { nameable } from './clubnames.js';
const MULTI = ['Bank Shots', 'Double Downs', 'Lucky Sevens'];
import { ANIMALS } from './packers.js';

export const POSITIONS = ['PG', 'SG', 'SF', 'PF', 'C'];
export const PLAYS = ['screen', 'givego', 'loop', 'triangle', 'wing'];
const NUMS = [1, 3, 23, 32, 55, 11, 7, 15, 44, 50];
// what each position is built like: a starter's numbers (a backup is a step down in everything but height)
const SHAPE = {
  PG: { ft: 6.1, hops: 0.5, spd: 0.9, handle: 0.92, pass: 0.92, close: 0.5, mid: 0.6, three: 0.68, fts: 0.86, hands: 0.75, reb: 0.2, stam: 0.7 },
  SG: { ft: 6.4, hops: 0.6, spd: 0.8, handle: 0.72, pass: 0.62, close: 0.55, mid: 0.7, three: 0.9, fts: 0.88, hands: 0.6, reb: 0.3, stam: 0.65 },
  SF: { ft: 6.7, hops: 0.85, spd: 0.7, handle: 0.6, pass: 0.55, close: 0.68, mid: 0.6, three: 0.55, fts: 0.8, hands: 0.55, reb: 0.5, stam: 0.65 },
  PF: { ft: 6.9, hops: 0.65, spd: 0.5, handle: 0.38, pass: 0.45, close: 0.75, mid: 0.6, three: 0.3, fts: 0.74, hands: 0.4, reb: 0.82, stam: 0.55 },
  C: { ft: 7.1, hops: 0.55, spd: 0.3, handle: 0.22, pass: 0.38, close: 0.82, mid: 0.35, three: 0.08, fts: 0.62, hands: 0.3, reb: 0.95, stam: 0.5 },
};
const TENS = [
  'Dime Swish Glide Bruno Tower Flip Corner Wing Post Stretch',
  'Zippo Arcs Soar Hammer Pillar Nix Dagger Loft Anvil Spire',
  'Dish Splash Skye Bull Tree Quick Range Swoop Brick Crane',
  'Handle Net Hover Crash Summit Dart Flick Kite Boulder Mast',
  'Pocket Rain Float Moose Steeple Jet Chalk Drift Slab Beam',
  'Feed Money Rise Ox Stack Blink String Hang Girder Peak',
  'Lob Bucket Hops Tank Ridge Whip Trey Sail Oak Pylon',
  'Thread Cash Vault Ram Crest Skip Arrow Gust Mallet Silo',
  'Alley Deep Spring Bison Turret Juke Pure Lift Granite Tall',
  'Pilot Wet Bound Rhino Alp Dodge Laser Breeze Plank Obelisk',
  'Dealer Flame Updraft Mack Belfry Scoot Marks Plume Ingot Stilt',
  'Spark Tickle Apex Brutus Minaret Pivot Gunner Wisp Timber Spar',
];
// (a player's numbers: his position's, give or take by a fixed hash, kept between 0.02 and 0.99; also Grid Iron's)
export const frac = (n) => { const x = Math.sin(n * 91.7 + 173.3) * 43758.5453; return x - Math.floor(x); };
export const r2 = (v) => Math.round(Math.max(0.02, Math.min(0.99, v)) * 100) / 100;
const team = (k, name, code, shirt, pattern, w, l, gf, ga, form, def, press, plays, crash, pace) => {
  const squad = TENS[k].split(' ').map((n, i) => {
    const pos = POSITIONS[i % 5], S = SHAPE[pos], bench = i >= 5, p = { name: n, num: NUMS[i], animal: ANIMALS[(k * 5 + i * 7 + 2) % ANIMALS.length], pos, ft: Math.round((S.ft + (frac(k * 23 + i * 5) - 0.5) * 0.3 - (bench ? 0.1 : 0)) * 10) / 10 };
    Object.keys(S).forEach((key, n2) => { if (key !== 'ft') p[key] = r2(S[key] + (frac(k * 29 + i * 11 + n2 * 3) - 0.5) * 0.16 - (bench ? 0.09 : 0)); });
    return p;
  });
  return { name, code, kit: { shirt, pattern }, w, l, gf, ga, form, squad, coach: ANIMALS[(k * 7 + 5) % ANIMALS.length], def, press, plays: Object.fromEntries(PLAYS.map((p, i) => [p, plays[i]])), crash, pace };
};
export const HOOPS = [
  team(0, 'Boardwalk Bank Shots', 'BWK', 'light', 'stripes', 13, 9, 2710, 2644, 1, 'man', 'half', [3, 2, 2, 1, 2], 0.5, 0.5),
  team(1, 'Neon Jackpots', 'NEO', 'dark', 'sash', 16, 6, 2798, 2590, 2, 'man', 'half', [2, 3, 1, 1, 3], 0.3, 0.9),
  team(2, 'Marina Aces', 'MAR', 'light', 'plain', 11, 11, 2650, 2655, 0, 'zone', 'sit', [2, 1, 3, 2, 2], 0.7, 0.4),
  team(3, 'Canyon Croupiers', 'CAN', 'dark', 'hoops', 9, 13, 2588, 2661, -1, 'man', 'sit', [1, 1, 1, 4, 2], 0.6, 0.2),
  team(4, 'Harbor Hi-Los', 'HAR', 'light', 'halves', 12, 10, 2684, 2640, 0, 'zone', 'half', [3, 1, 2, 2, 3], 0.5, 0.6),
  team(5, 'Velvet Wildcards', 'VEL', 'dark', 'plain', 14, 8, 2742, 2630, 1, 'man', 'sit', [2, 2, 3, 1, 2], 0.2, 0.8),
  team(6, 'Mesa Longshots', 'MES', 'light', 'sash', 10, 12, 2701, 2733, -1, 'man', 'half', [2, 1, 4, 1, 2], 0.4, 0.7),
  team(7, 'Sunset Shufflers', 'SUN', 'dark', 'stripes', 12, 10, 2622, 2601, 1, 'zone', 'sit', [1, 2, 1, 4, 3], 0.8, 0.3),
  team(8, 'Glacier Double Downs', 'GLA', 'light', 'hoops', 8, 14, 2570, 2688, -2, 'man', 'sit', [4, 2, 1, 1, 2], 0.9, 0.5),
  team(9, 'Copper Kings', 'COP', 'dark', 'halves', 15, 7, 2760, 2618, 1, 'man', 'half', [3, 3, 1, 1, 4], 0.6, 0.6),
  team(10, 'Lagoon Lucky Sevens', 'LAG', 'light', 'plain', 7, 15, 2603, 2745, -1, 'zone', 'half', [2, 2, 2, 2, 2], 0.4, 1),
  team(11, 'Summit Stackers', 'SUM', 'dark', 'plain', 11, 11, 2640, 2652, 0, 'man', 'half', [2, 2, 2, 2, 3], 1, 0.4),
];
const MASCOT = { BWK:'vault',NEO:'slot',MAR:'ace',CAN:'rake',HAR:'hilo',VEL:'joker',MES:'horseshoe',SUN:'cards',GLA:'double',COP:'crown',LAG:'clover',SUM:'stack' }; // (each club's symbol: the House's own things, logoart.js th.*)
HOOPS.forEach((c) => { c.mascot = `th.${MASCOT[c.code]}`; });
HOOPS.forEach((c) => nameable(c, { prefix: 'DH_', nick: MULTI.find((m) => c.name.endsWith(` ${m}`)) })); // (place, name and code as Build mode has them: clubnames.js)
