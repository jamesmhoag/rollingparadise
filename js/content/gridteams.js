// Grid Iron's teams (docs/GRIDIRON.md, Stage 20). Twelve teams of their own, each with a name, a three-letter code for
// the score bar, a stadium, a uniform in the six tones, a mascot that is one of Beast Racing's beasts (content/beasts.js
// KINDS), a head coach and two coordinators, its own way of playing, a squad of 24 (the eleven on offence, the eleven
// on defence, a kicker and a punter) and a record from before the House started keeping count (run.js adds every game
// since, the league's and the ones on your TVs). Everyone is one of the twelve animals everyone in the building is, and
// a squad mixes them.
//
// kit: { shirt: 'light' | 'dark', pattern: one of clubs.js's KIT_PATTERNS }; w, l: games won and lost; gf, ga: points
// for and against; form: how the team comes in (−2 … +2).
// The way it plays (GT-2): run (0 … 1: how much it runs against passing), aggr (0 … 1: fourth downs and two-point tries),
// blitz (0 … 1: how often its defence sends an extra man).
// A player: { name (10 letters at most), num, animal, pos, and 0 … 1 each: spd, str, agi, hands, blk, rush, cov, tkl,
// arm, acc, leg, aim, disc, stam, tec (technique: GM-1), ty: his ten matchup types (TYPES), and el: how elusive he is (GM-21) }. The squad is in this order: OFFENCE, then DEFENCE, then K and P.
import { ANIMALS } from './packers.js';
import { frac, r2 } from './hoopteams.js';

export const OFFENCE = ['QB', 'RB', 'WR', 'WR', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT'];
export const DEFENCE = ['DE', 'DT', 'DT', 'DE', 'OLB', 'MLB', 'OLB', 'CB', 'CB', 'FS', 'SS'];
export const SQUAD = [...OFFENCE, ...DEFENCE, 'K', 'P'];
export const QB = 0, RB = 1, WR1 = 2, WR2 = 3, WR3 = 4, TE = 5, K_AT = 22, P_AT = 23; // (places in the squad)
const NUMS = [12, 28, 81, 11, 17, 87, 71, 66, 52, 64, 77, 94, 97, 93, 91, 55, 54, 58, 24, 21, 31, 33, 3, 8];
// what each position is built like (a player is his position's, give or take)
const SHAPE = {
  QB: { spd: 0.45, str: 0.4, agi: 0.45, hands: 0.4, blk: 0.1, rush: 0.1, cov: 0.1, tkl: 0.15, arm: 0.85, acc: 0.8, leg: 0.1, aim: 0.1, disc: 0.8, stam: 0.7, tec: 0.75 },
  RB: { spd: 0.85, str: 0.65, agi: 0.85, hands: 0.6, blk: 0.4, rush: 0.2, cov: 0.2, tkl: 0.2, arm: 0.2, acc: 0.1, leg: 0.1, aim: 0.1, disc: 0.65, stam: 0.6, tec: 0.5 },
  WR: { spd: 0.9, str: 0.4, agi: 0.8, hands: 0.82, blk: 0.3, rush: 0.1, cov: 0.25, tkl: 0.15, arm: 0.2, acc: 0.1, leg: 0.1, aim: 0.1, disc: 0.65, stam: 0.7, tec: 0.6 },
  TE: { spd: 0.6, str: 0.75, agi: 0.5, hands: 0.72, blk: 0.7, rush: 0.2, cov: 0.2, tkl: 0.25, arm: 0.1, acc: 0.1, leg: 0.1, aim: 0.1, disc: 0.7, stam: 0.65, tec: 0.55 },
  OL: { spd: 0.25, str: 0.9, agi: 0.3, hands: 0.2, blk: 0.82, rush: 0.2, cov: 0.05, tkl: 0.2, arm: 0.05, acc: 0.05, leg: 0.05, aim: 0.05, disc: 0.62, stam: 0.6, tec: 0.62 },
  DE: { spd: 0.6, str: 0.8, agi: 0.6, hands: 0.3, blk: 0.2, rush: 0.82, cov: 0.2, tkl: 0.72, arm: 0.05, acc: 0.05, leg: 0.05, aim: 0.05, disc: 0.6, stam: 0.55, tec: 0.58 },
  DT: { spd: 0.35, str: 0.92, agi: 0.35, hands: 0.2, blk: 0.2, rush: 0.72, cov: 0.1, tkl: 0.7, arm: 0.05, acc: 0.05, leg: 0.05, aim: 0.05, disc: 0.6, stam: 0.5, tec: 0.52 },
  OLB: { spd: 0.7, str: 0.65, agi: 0.6, hands: 0.4, blk: 0.2, rush: 0.62, cov: 0.55, tkl: 0.78, arm: 0.05, acc: 0.05, leg: 0.05, aim: 0.05, disc: 0.65, stam: 0.65, tec: 0.55 },
  MLB: { spd: 0.62, str: 0.72, agi: 0.55, hands: 0.45, blk: 0.2, rush: 0.5, cov: 0.55, tkl: 0.86, arm: 0.05, acc: 0.05, leg: 0.05, aim: 0.05, disc: 0.7, stam: 0.65, tec: 0.66 },
  CB: { spd: 0.9, str: 0.4, agi: 0.85, hands: 0.55, blk: 0.1, rush: 0.2, cov: 0.82, tkl: 0.55, arm: 0.05, acc: 0.05, leg: 0.05, aim: 0.05, disc: 0.62, stam: 0.7, tec: 0.66 },
  FS: { spd: 0.82, str: 0.5, agi: 0.7, hands: 0.6, blk: 0.1, rush: 0.2, cov: 0.75, tkl: 0.65, arm: 0.05, acc: 0.05, leg: 0.05, aim: 0.05, disc: 0.68, stam: 0.7, tec: 0.66 },
  SS: { spd: 0.75, str: 0.62, agi: 0.6, hands: 0.5, blk: 0.1, rush: 0.35, cov: 0.65, tkl: 0.8, arm: 0.05, acc: 0.05, leg: 0.05, aim: 0.05, disc: 0.62, stam: 0.7, tec: 0.6 },
  K: { spd: 0.3, str: 0.3, agi: 0.3, hands: 0.3, blk: 0.05, rush: 0.05, cov: 0.05, tkl: 0.15, arm: 0.1, acc: 0.1, leg: 0.8, aim: 0.82, disc: 0.85, stam: 0.9, tec: 0.3 },
  P: { spd: 0.3, str: 0.3, agi: 0.3, hands: 0.6, blk: 0.05, rush: 0.05, cov: 0.05, tkl: 0.15, arm: 0.2, acc: 0.2, leg: 0.8, aim: 0.72, disc: 0.85, stam: 0.9, tec: 0.3 },
};
// (the line's tackles are quicker and more technical than its guards, the centre the most technical: GM-1)
const LINE = { LT: { agi: 0.1, tec: 0.08, str: -0.04 }, RT: { agi: 0.08, tec: 0.06, str: -0.03 }, C: { tec: 0.1 } };
const shapeOf = (pos) => { const S = SHAPE[pos] || SHAPE[['LT', 'LG', 'C', 'RG', 'RT'].includes(pos) ? 'OL' : 'WR'], d = LINE[pos]; if (!d) return S; const o = { ...S }; for (const k in d) o[k] = S[k] + d[k]; return o; };
// each team's 24, in squad order (SQUAD)
const NAMES = [
  'Hale Bruno Dash Spark Wick Tank Boulder Anvil Slab Girder Ox Crush Pillar Mauler Rampart Steel Hatch Rook Blink Vane Hawke Crest Boot Hang',
  'Gunner Plow Rocket Skip Jett Hulk Mack Brick Keel Stout Bulwark Wreck Mound Barrel Wrath Talon Brace Lurch Swipe Lynx Ward Scout Toe Lofty',
  'Ace Trundle Zoom Flick Arrow Bash Granite Stack Hinge Rivet Stump Rumble Silo Quarry Havoc Grip Bolt Rook Shade Flint Lock Dunn Spike Hover',
  'Sling Burl Bolt Whisk Glide Sledge Bastion Trunk Cog Clamp Brawn Fury Boulder Tusk Gnash Clasp Pike Blaze Shadow Fox Knox Haven Punt Soar',
  'Cannon Bowl Flash Strut Veer Ram Turret Plank Pivot Beam Wall Storm Kiln Bulk Ravage Snare Hook Scamp Mirror Trace Guard Strong Arc Arch',
  'Laser Rumbo Comet Sprite Lark Bison Tower Mortar Spindle Truss Forge Thunder Crag Mass Rampage Claw Prowl Dart Sticky Glint Prowler Mason Hoist Sky',
  'Duke Barrow Streak Darter Wren Moose Ridge Cinder Axle Joist Kodiak Blitz Butte Hulking Maraud Seize Pounce Zip Cling Watch Vigil Brock Lift Rainbow',
  'Rifle Tumble Blur Swerve Kite Brute Summit Slate Socket Strut Bunker Riot Mesa Boulder Prow Fang Stalk Whip Hound Sentry Patrol Hart Swing Drift',
  'Marksman Thump Dashel Fleet Feather Hammer Fortress Cobble Axis Brace Trench Tempest Plateau Heft Sack Snatch Lurk Swift Tether Scope Rover Mill Kick Float',
  'General Churn Rocketa Nimble Plume Oxen Citadel Flag Gear Spar Moat Gale Atlas Brunt Raze Gripper Hunt Jinx Glue Beacon Lantern Rowe Leg Glider',
  'Sniper Grinder Turbo Twist Swallow Bullock Keep Paver Crank Lintel Dyke Squall Colossus Hefty Blight Hold Chase Vapor Leech Owl Sentinel Thorne Pegg Loft',
  'Captain Trucker Bullet Slip Wisp Steer Rampart Tile Ratchet Rafter Levee Cyclone Monolith Bulky Plunder Vise Stalker Flit Shadower Signal Warden Gale Blast Sail',
];
const KEYS = Object.keys(SHAPE.QB);
// The matchup types (GM-1): what a player is in each kind of meeting, made of his numbers and how much his position
// trains it. The offence's: ball carrying, passing, route running, pass protection, run blocking; the defence's:
// tackling, pass rushing, route covering, pushing the pocket, getting off blocks. Anyone can be in any of them (a
// lineman can carry a fumble, a corner can block on a return, a kicker can tackle, badly); the side's own are better
// at its own. The kicks are the same: a return is ball carrying, its blocks run blocking, the cover tackling and
// getting off blocks.
export const TYPES = ['carry', 'pass', 'route', 'protect', 'runblock', 'tackle', 'rush', 'cover', 'pocket', 'shed'];
const GROUP = (pos) => (pos === 'QB' ? 'qb' : ['RB', 'WR', 'TE'].includes(pos) ? pos.toLowerCase() : ['LT', 'LG', 'C', 'RG', 'RT'].includes(pos) ? 'ol' : ['DE', 'DT'].includes(pos) ? 'dl' : ['OLB', 'MLB'].includes(pos) ? 'lb' : ['CB', 'FS', 'SS'].includes(pos) ? 'db' : 'k');
// (how much each group is trained in each type: 1 its own trade, less the further from it)
const TRAIN = {
  carry: { qb: 0.85, rb: 1, wr: 1, te: 0.95, ol: 0.55, dl: 0.6, lb: 0.75, db: 0.85, k: 0.45 },
  pass: { qb: 1, rb: 0.35, wr: 0.35, te: 0.3, ol: 0.2, dl: 0.2, lb: 0.2, db: 0.25, k: 0.4 },
  route: { qb: 0.5, rb: 0.9, wr: 1, te: 0.95, ol: 0.3, dl: 0.3, lb: 0.5, db: 0.7, k: 0.3 },
  protect: { qb: 0.4, rb: 0.8, wr: 0.55, te: 0.9, ol: 1, dl: 0.6, lb: 0.6, db: 0.5, k: 0.3 },
  runblock: { qb: 0.4, rb: 0.75, wr: 0.75, te: 0.95, ol: 1, dl: 0.65, lb: 0.7, db: 0.65, k: 0.3 },
  tackle: { qb: 0.45, rb: 0.6, wr: 0.6, te: 0.65, ol: 0.6, dl: 1, lb: 1, db: 1, k: 0.4 },
  rush: { qb: 0.3, rb: 0.5, wr: 0.4, te: 0.55, ol: 0.55, dl: 1, lb: 0.9, db: 0.7, k: 0.3 },
  cover: { qb: 0.3, rb: 0.5, wr: 0.7, te: 0.5, ol: 0.25, dl: 0.4, lb: 0.85, db: 1, k: 0.3 },
  pocket: { qb: 0.3, rb: 0.45, wr: 0.35, te: 0.55, ol: 0.6, dl: 1, lb: 0.8, db: 0.5, k: 0.3 },
  shed: { qb: 0.4, rb: 0.6, wr: 0.6, te: 0.7, ol: 0.6, dl: 1, lb: 0.95, db: 0.85, k: 0.4 },
};
const MAKE = {
  carry: (p) => 0.3 * p.agi + 0.25 * p.spd + 0.2 * p.str + 0.25 * p.hands, pass: (p) => 0.45 * p.acc + 0.35 * p.arm + 0.2 * p.tec,
  route: (p) => 0.3 * p.hands + 0.25 * p.agi + 0.2 * p.spd + 0.25 * p.tec, protect: (p) => 0.6 * p.blk + 0.2 * p.str + 0.2 * p.tec,
  runblock: (p) => 0.6 * p.blk + 0.3 * p.str + 0.1 * p.agi, tackle: (p) => 0.7 * p.tkl + 0.15 * p.str + 0.15 * p.tec,
  rush: (p) => 0.6 * p.rush + 0.25 * p.spd + 0.15 * p.agi, cover: (p) => 0.7 * p.cov + 0.15 * p.spd + 0.15 * p.agi,
  pocket: (p) => 0.55 * p.rush + 0.45 * p.str, shed: (p) => 0.45 * p.rush + 0.25 * p.str + 0.3 * p.tec,
};
// GM-21 how he goes about it: elusive (1: goes round what is in his way to where he is going, if his numbers let him) or
// aggressive (0: takes on whatever is in the way), by his position's way, his agility against his power, and himself
const EL = { qb: 0.5, rb: 0.65, wr: 0.75, te: 0.3, ol: 0.1, dl: 0.4, lb: 0.35, db: 0.65, k: 0.6 };
export const elusiveOf = (p, salt = 0) => r2(Math.min(1, Math.max(0, EL[GROUP(p.pos)] + 0.6 * (p.agi - p.str) + (frac(salt * 17 + p.num * 7) - 0.5) * 0.3)));
// (a player's ten, made once: his numbers worked up by his position's training, scaled so his own trade sits near his best numbers)
const typesOf = (p) => { const g = GROUP(p.pos), o = {}; for (const ty of TYPES) o[ty] = r2(Math.min(1, MAKE[ty](p) * TRAIN[ty][g] * 1.15)); return o; };
const team = (k, name, code, stadium, shirt, pattern, mascot, w, l, gf, ga, form, run, aggr, blitz) => {
  const squad = NAMES[k].split(' ').map((n, i) => {
    const pos = SQUAD[i], S = shapeOf(pos), p = { name: n.slice(0, 10), num: NUMS[i], animal: ANIMALS[(k * 5 + i * 7 + 3) % ANIMALS.length], pos };
    KEYS.forEach((key, n2) => { p[key] = r2(S[key] + (frac(k * 31 + i * 13 + n2 * 3) - 0.5) * 0.2); });
    p.ty = typesOf(p); p.el = elusiveOf(p, k * 31 + i); return p;
  });
  const coach = (n) => ANIMALS[(k * 7 + n * 5 + 1) % ANIMALS.length];
  return { name, code, stadium, kit: { shirt, pattern }, mascot, w, l, gf, ga, form, squad, bench: benchOf(k), coach: coach(0), oc: coach(1), dc: coach(2), run, aggr, blitz };
};
// The bench (docs/GRIDIRON.md GT-5): six backups a team, one for each group (a quarterback, a back, a receiver, a
// lineman each side of the ball, a defensive back), a step down from the starters. Whoever goes off hurt is replaced
// by his group's backup; BENCH_FOR: the group each squad place draws from.
export const BENCH = ['QB', 'RB', 'WR', 'OL', 'DL', 'DB'];
export const BENCH_FOR = SQUAD.map((pos) => (pos === 'QB' ? 0 : pos === 'RB' ? 1 : pos === 'WR' || pos === 'TE' ? 2 : ['LT', 'LG', 'C', 'RG', 'RT'].includes(pos) ? 3 : ['DE', 'DT', 'OLB', 'MLB'].includes(pos) ? 4 : ['CB', 'FS', 'SS'].includes(pos) ? 5 : -1));
const PRE = ['Bram', 'Cole', 'Dax', 'Fen', 'Gus', 'Hux', 'Ike', 'Jax', 'Kip', 'Lux', 'Moe', 'Nix'], SUF = ['ley', 'ton', 'ard', 'ick', 'er', 'son'];
const STAND_IN = { QB: 'QB', RB: 'RB', WR: 'WR', OL: 'LG', DL: 'DT', DB: 'CB' };
const benchOf = (k) => BENCH.map((g, j) => { const pos = STAND_IN[g], S = shapeOf(pos), p = { name: PRE[(k * 5 + j * 7) % 12] + SUF[(k + j) % 6], num: [7, 35, 84, 68, 98, 26][j], animal: ANIMALS[(k * 3 + j * 5 + 7) % ANIMALS.length], pos, bench: g };
  KEYS.forEach((key, n2) => { p[key] = r2((S[key] + (frac(k * 37 + j * 11 + n2 * 5) - 0.5) * 0.2) * 0.9); }); p.ty = typesOf(p); p.el = elusiveOf(p, k * 37 + j + 200); return p; });
// (the season before the House: seventeen games a team)
export const GRID = [
  team(0, 'Paradise Bears', 'PAR', 'Royal Paradise Field', 'dark', 'plain', 'bear', 11, 6, 402, 341, 1, 0.5, 0.55, 0.35),
  team(1, 'Boardwalk Elks', 'BWK', 'Boardwalk Bowl', 'light', 'stripes', 'elk', 9, 8, 371, 366, 0, 0.55, 0.4, 0.3),
  team(2, 'Neon Wolves', 'NEO', 'Neon Dome', 'dark', 'sash', 'wolf', 12, 5, 418, 322, 2, 0.4, 0.6, 0.45),
  team(3, 'Marina Crocodiles', 'MAR', 'Marina Park', 'light', 'hoops', 'crocodile', 7, 10, 330, 377, -1, 0.6, 0.35, 0.25),
  team(4, 'Canyon Vultures', 'CAN', 'Canyon Stadium', 'dark', 'halves', 'vulture', 8, 9, 352, 361, 0, 0.45, 0.5, 0.4),
  team(5, 'Velvet Elephants', 'VEL', 'Velvet Field', 'light', 'plain', 'elephant', 10, 7, 380, 349, 1, 0.65, 0.3, 0.2),
  team(6, 'Mesa Scorpions', 'MES', 'Mesa Memorial', 'dark', 'stripes', 'scorpion', 6, 11, 318, 392, -2, 0.4, 0.65, 0.5),
  team(7, 'Harbor Herons', 'HAR', 'Harbor Field', 'light', 'sash', 'heron', 9, 8, 364, 358, 0, 0.35, 0.45, 0.35),
  team(8, 'Copper Hippos', 'COP', 'Copper Coliseum', 'dark', 'hoops', 'hippo', 10, 7, 376, 340, 1, 0.7, 0.4, 0.3),
  team(9, 'Lagoon Otters', 'LAG', 'Lagoon Stadium', 'light', 'halves', 'otter', 5, 12, 301, 410, -1, 0.5, 0.55, 0.3),
  team(10, 'Glacier Ravens', 'GLA', 'Glacier Field', 'dark', 'plain', 'raven', 8, 9, 345, 355, 0, 0.45, 0.45, 0.55),
  team(11, 'Sunset Camels', 'SUN', 'Sunset Bowl', 'light', 'stripes', 'camel', 7, 10, 339, 371, -1, 0.55, 0.5, 0.25),
];
