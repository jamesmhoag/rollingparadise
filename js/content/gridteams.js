// Grid Iron's teams (docs/GRIDIRON.md, Stage 20). Twelve teams of their own, each with a name, a three-letter code for
// the score bar, a stadium, a uniform in the six tones, a mascot (an animal known for the game: power, speed, the hunt;
// GT-6f, drawn in action, side on and face on in content/logoart.js; where it is one of Beast Racing's beasts it runs
// the half-time race), a head coach and two coordinators, its own way of playing, a squad of 24 (the eleven on offence, the eleven
// on defence, a kicker and a punter) and a record from before the House started keeping count (run.js adds every game
// since, the league's and the ones on your TVs). Everyone is one of the twelve animals everyone in the building is, and
// a squad mixes them.
//
// kit: { shirt: 'light' | 'dark', pattern: one of clubs.js's KIT_PATTERNS }; w, l: games won and lost; gf, ga: points
// for and against; form: how the team comes in (−2 … +2).
// The way it plays (GT-2): run (0 … 1: how much it runs against passing), aggr (0 … 1: fourth downs and two-point tries),
// blitz (0 … 1: how often its defence sends an extra man).
// A player: { name (10 letters at most), num, animal, pos, and 0 … 1 each: spd, str, agi, hands, blk, rush, cov, tkl,
// arm, acc, leg, aim, disc, stam, tec (technique: GM-1), sk: his PAST in each of the ten skills (SKILLS, MX-2), and el: how elusive he is (GM-21) }. The squad is in this order: OFFENCE, then DEFENCE, then K and P.
import { nameable } from './clubnames.js';
import { ANIMALS } from './packers.js';
import { frac, r2 } from './hoopteams.js';
import { RNG } from '../util.js';

export const OFFENCE = ['QB', 'RB', 'WR', 'WR', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT'];
export const DEFENCE = ['DE', 'DT', 'DT', 'DE', 'OLB', 'MLB', 'OLB', 'CB', 'CB', 'FS', 'SS'];
export const SQUAD = [...OFFENCE, ...DEFENCE, 'K', 'P'];
export const QB = 0, RB = 1, WR1 = 2, WR2 = 3, WR3 = 4, TE = 5, K_AT = 22, P_AT = 23; // (places in the squad)
const NUMS = [12, 28, 81, 11, 17, 87, 71, 66, 52, 64, 77, 94, 97, 93, 91, 55, 54, 58, 24, 21, 31, 33, 3, 8];
// what each position is built like (a player is his position's, give or take)
const SHAPE = {
  QB: { spd: 0.54, str: 0.45, agi: 0.52, hands: 0.4, blk: 0.1, rush: 0.1, cov: 0.1, tkl: 0.15, arm: 0.85, acc: 0.8, leg: 0.1, aim: 0.1, disc: 0.8, stam: 0.7, tec: 0.75 },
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
  FB: { spd: 0.62, str: 0.8, agi: 0.55, hands: 0.55, blk: 0.75, rush: 0.2, cov: 0.2, tkl: 0.35, arm: 0.1, acc: 0.1, leg: 0.1, aim: 0.1, disc: 0.72, stam: 0.65, tec: 0.55 },
  NT: { spd: 0.28, str: 0.97, agi: 0.3, hands: 0.2, blk: 0.2, rush: 0.62, cov: 0.05, tkl: 0.72, arm: 0.05, acc: 0.05, leg: 0.05, aim: 0.05, disc: 0.62, stam: 0.45, tec: 0.52 },
  LS: { spd: 0.35, str: 0.7, agi: 0.35, hands: 0.55, blk: 0.62, rush: 0.1, cov: 0.1, tkl: 0.35, arm: 0.3, acc: 0.85, leg: 0.05, aim: 0.6, disc: 0.85, stam: 0.8, tec: 0.7 },
  K: { spd: 0.3, str: 0.3, agi: 0.3, hands: 0.3, blk: 0.05, rush: 0.05, cov: 0.05, tkl: 0.15, arm: 0.1, acc: 0.1, leg: 0.8, aim: 0.82, disc: 0.85, stam: 0.9, tec: 0.3 },
  P: { spd: 0.3, str: 0.3, agi: 0.3, hands: 0.6, blk: 0.05, rush: 0.05, cov: 0.05, tkl: 0.15, arm: 0.2, acc: 0.2, leg: 0.8, aim: 0.72, disc: 0.85, stam: 0.9, tec: 0.3 },
};
// (the line's tackles are quicker and more technical than its guards, the centre the most technical: GM-1)
const LINE = { LT: { agi: 0.1, tec: 0.08, str: -0.04 }, RT: { agi: 0.08, tec: 0.06, str: -0.03 }, C: { tec: 0.1 } };
// GT-1a a passer's legs: most run as a linebacker does, about one in four as a back, one in twenty as a receiver or a
// corner (his speed and his agility; a seed of his own decides which)
export const qbLegs = (p, f) => { if (p.pos !== 'QB') return; const [ds, da, dp] = f < 0.05 ? [0.42, 0.34, 0.22] : f < 0.3 ? [0.3, 0.24, 0.16] : [0.04, 0.02, 0.03]; p.spd = r2(Math.min(1, p.spd + ds)); p.agi = r2(Math.min(1, p.agi + da)); p.str = r2(Math.min(1, p.str + dp)); p.legs = f < 0.05 ? 'runner' : f < 0.3 ? 'mobile' : 'pocket'; }; // (his getting going is power's, GM-40; GK-38 what kind of passer that makes him: a runner, mobile, or a pocket passer)
export const shapeOf = (pos) => { const S = SHAPE[pos] || SHAPE[['LT', 'LG', 'C', 'RG', 'RT'].includes(pos) ? 'OL' : 'WR'], d = LINE[pos]; if (!d) return S; const o = { ...S }; for (const k in d) o[k] = S[k] + d[k]; return o; };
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
  'Barley Thicket Scurry Hop Bramble Clover Burrow Loam Furrow Sod Warren Thistle Hollow Root Dig Snip Thump Bounce Nibble Tuft Whisker Fern Dandy Puff',
  'Stallion Gallop Canter Trot Mane Bridle Saddle Halter Stirrup Farrier Bronco Mustang Paddock Forelock Fetlock Withers Spur Lasso Buckle Rein Haycart Corral Shoe Pommel',
  'Prairie Stampede Horn Hoof Range Grazer Sage Dusty Tumble Bluff Chuck Bramwell Drover Ridgely Gulch Coyle Drift Scrub Mesquite Pinto Cassidy Ranger Bolo Yonder',
  'Granite Silverback Summit Crag Peak Boulder Scree Talus Gusty Cliff Ledger Cairn Alpen Morrow Tor Shale Basalt Frost Hightower Ascent Rook Pinnacle Gale Updraft',
  'Tusker Bristle Pine Spruce Cedar Larch Sleet Hoar Rime Timber Snowcap Glacier Hemlock Frostbite Chill Icicle Quill Rooter Snout Bramble Grunt Wallow Tamarack Fir',
  'Outback Boomer Jumper Dingo Mallee Spinifex Bluey Billabong Swag Dusty Ochre Mulga Coolabah Wombat Jackeroo Drongo Brumby Gully Sandy Dune Ridge Bandit Kicker Pouch',
  'Lily Croak Ripple Spring Puddle Bog Marsh Leap Splash Pond Tadpole Reed Bullrush Cattail Mossy Glimmer Murmur Brook Rill Dew Sedge Peeper Fennel Willow',
  'Swarm Chirp Blossom Petal Meadow Pollen Thrum Buzz Hopper Clove Sepal Nectar Bloom Stem Bramble Hum Whirr Skitter Leaf Sprig Lavender Posy Hayseed Breeze',
  'Thorn Gore Brander Matador Toro Barb Hedger Briar Spike Ironhorn Charge Snort Rodeo Stomp Paw Brawler Butch Bully Brindle Steers Arena Bramble Cape Picador',
  'Honk Gander Paddy Rice Monsoon Sodden Mire Wader Gosling Flock Plume Down Silt Puddler Squall Rainey Muddle Mudflat Drizzle Fen Quack Mallard Pintail Nimbus',
  'Grace Swanson Lagoon Canal Reedy Glide Feather Lark Pirouette Elegance Mute Cygnet Willowby Ripley Arch Bridge Lock Weir Barge Tow Lantern Ferry Oar Gondola',
  'Shell Coral Tide Reef Kelp Current Lagoonie Brine Anemone Shoal Snapper Drifter Barnacle Surf Wave Salt Spray Undertow Pearl Atoll Nautilus Sandbar Ebb Flipper',
];
export const KEYS = Object.keys(SHAPE.QB);
// MX-2 (docs/MATCHUPS.md) every player's PAST (power, agility, speed, technique) in each of ten skills: carrying,
// chasing, tackling, blocking, passing, catching, defending (the pass rush, coverage, getting off blocks), running (a
// path or a route), reading and kicking. Each is made from his body (strength, agility, speed, technique) and his
// trade's numbers (hands, blocking, the rush, coverage, tackling, the arm and accuracy, the leg and the aim, his
// discipline), worked up by how much his position trains the skill (1 its own trade, less the further from it) and his
// own spread, so a man can be quick on his routes and slow to read, strong tackling and weak blocking.
export const SKILLS = ['carrying', 'chasing', 'tackling', 'blocking', 'passing', 'catching', 'defending', 'running', 'reading', 'kicking'];
export const GROUP = (pos) => (pos === 'QB' ? 'qb' : pos === 'FB' ? 'rb' : ['RB', 'WR', 'TE'].includes(pos) ? pos.toLowerCase() : ['LT', 'LG', 'C', 'RG', 'RT', 'LS'].includes(pos) ? 'ol' : ['DE', 'DT', 'NT'].includes(pos) ? 'dl' : ['OLB', 'MLB'].includes(pos) ? 'lb' : ['CB', 'FS', 'SS'].includes(pos) ? 'db' : 'k');
const TRAIN = {
  carrying: { qb: 0.85, rb: 1, wr: 1, te: 0.95, ol: 0.55, dl: 0.6, lb: 0.75, db: 0.85, k: 0.45 },
  chasing: { qb: 0.5, rb: 0.75, wr: 0.75, te: 0.7, ol: 0.6, dl: 0.85, lb: 1, db: 1, k: 0.45 },
  tackling: { qb: 0.45, rb: 0.6, wr: 0.6, te: 0.65, ol: 0.6, dl: 1, lb: 1, db: 1, k: 0.4 },
  blocking: { qb: 0.4, rb: 0.8, wr: 0.7, te: 0.95, ol: 1, dl: 0.65, lb: 0.7, db: 0.6, k: 0.3 },
  passing: { qb: 1, rb: 0.35, wr: 0.35, te: 0.3, ol: 0.2, dl: 0.2, lb: 0.2, db: 0.25, k: 0.4 },
  catching: { qb: 0.4, rb: 0.75, wr: 1, te: 0.95, ol: 0.2, dl: 0.35, lb: 0.55, db: 0.75, k: 0.3 }, // (GT-7b a back's hands at best a defensive back's)
  defending: { qb: 0.3, rb: 0.5, wr: 0.6, te: 0.55, ol: 0.55, dl: 1, lb: 1, db: 1, k: 0.3 },
  running: { qb: 0.7, rb: 0.9, wr: 1, te: 0.95, ol: 0.3, dl: 0.4, lb: 0.6, db: 0.8, k: 0.3 },
  reading: { qb: 1, rb: 0.65, wr: 0.7, te: 0.65, ol: 0.75, dl: 0.65, lb: 0.95, db: 0.9, k: 0.3 },
  kicking: { qb: 0.3, rb: 0.2, wr: 0.2, te: 0.2, ol: 0.15, dl: 0.15, lb: 0.15, db: 0.2, k: 1 },
};
// (each skill's four from his numbers: P strength, A agility, S speed, T technique, and his trade's)
export const mix = (a, x, b, y) => a * x + b * y;
// (a skill on his body and his trade's number in it: speed and agility mostly his body's, power his strength with some
// of the trade, technique mostly the trade)
export const ON = (p, trade) => ({ pow: mix(0.7, p.str, 0.3, trade), agi: mix(0.85, p.agi, 0.15, trade), spd: mix(0.85, p.spd, 0.15, trade), tec: mix(0.4, p.tec, 0.6, trade) });
const MAKE = {
  carrying: (p) => ON(p, mix(0.5, p.hands, 0.5, p.agi)),
  chasing: (p) => ON(p, p.tkl),
  tackling: (p) => ON(p, p.tkl),
  blocking: (p) => ON(p, p.blk),
  passing: (p) => ({ pow: p.arm, agi: mix(0.5, p.agi, 0.5, p.acc), spd: mix(0.5, p.arm, 0.5, p.acc), tec: p.acc }),
  catching: (p) => ON(p, p.hands),
  defending: (p, g) => ON(p, g === 'dl' ? p.rush : g === 'db' ? p.cov : Math.max(p.rush, p.cov)),
  running: (p) => ON(p, mix(0.5, p.hands, 0.5, p.tec)),
  reading: (p) => ({ pow: mix(0.5, p.tec, 0.5, p.disc), agi: mix(0.6, p.tec, 0.4, p.agi), spd: mix(0.7, p.tec, 0.3, p.spd), tec: p.tec }),
  kicking: (p) => ({ pow: p.leg, agi: mix(0.5, p.agi, 0.5, p.aim), spd: p.leg, tec: p.aim }),
};
// GM-21 how he goes about it: elusive (1: goes round what is in his way to where he is going, if his numbers let him) or
// aggressive (0: takes on whatever is in the way), by his position's way, his agility against his power, and himself
const EL = { qb: 0.5, rb: 0.65, wr: 0.75, te: 0.3, ol: 0.1, dl: 0.4, lb: 0.35, db: 0.65, k: 0.6 };
export const elusiveOf = (p, salt = 0) => r2(Math.min(1, Math.max(0, EL[GROUP(p.pos)] + 0.6 * (p.agi - p.str) + (frac(salt * 17 + p.num * 7) - 0.5) * 0.3)));
// (a player's forty, made once: each skill's four from his numbers, worked up by his position's training, and his own
// spread in each: the same seed every time)
// KP-4 snapping is in the passing family (the owner, 24 December): a centre's and a long snapper's passing is the snap,
// made from his technique and his accuracy with the ball and trained as part of his trade (the centre an ordinary
// passer at it, the long snapper a good one)
const SNAPS = { C: 0.75, LS: 1 }, SNAP = (p) => ({ pow: mix(0.5, p.str, 0.5, p.arm), agi: mix(0.5, p.agi, 0.5, p.acc), spd: mix(0.4, p.arm, 0.6, p.acc), tec: mix(0.6, p.tec, 0.4, p.acc) });
export const skillsOf = (p, salt = 0) => { const g = GROUP(p.pos), o = {}; SKILLS.forEach((sk, j) => { const sn = sk === 'passing' && SNAPS[p.pos] != null, f = sn ? SNAP(p) : MAKE[sk](p, g), tr = 0.45 + 0.55 * (sn ? SNAPS[p.pos] : TRAIN[sk][g]); o[sk] = {}; ['pow', 'agi', 'spd', 'tec'].forEach((m, n) => { o[sk][m] = r2(Math.max(0.02, Math.min(1, (f[m] ?? 0.3) * tr + (frac(salt * 13 + j * 7 + n * 3 + p.num) - 0.5) * 0.12))); }); }); return o; };
// PR-1 PR-2 PR-3 the one maker of every man (a starter, a backup, the practice squad, the draft, the street): his
// position's shape, one or two real strengths and one or two real holes among what his position uses (not every number
// moving together), a little of his own either way, all of it at his level (TIERS: how good he is at his prime)
export const TIERS = { star: 1.08, starter: 1, role: 0.91, depth: 0.87, ps: 0.81 };
// GL-2 the body's prime and the age a position retires by (the off-season ages every man toward and past it)
export const PEAK = { qb: 29, rb: 25, wr: 26, te: 27, ol: 28, dl: 27, lb: 27, db: 26, k: 30 }, OLDEST = { qb: 39, rb: 32, wr: 34, te: 34, ol: 36, dl: 35, lb: 34, db: 34, k: 41 };
// PR-1 a man made younger than his prime: what the years to it would add taken off (the off-season's own growth, GL-2:
// the body toward the prime, the craft every year, the arm and the leg a little), so his level is what he grows into
const BODY_K = ['spd', 'agi', 'str', 'stam'], CRAFT_K = ['tec', 'disc', 'acc', 'aim', 'hands', 'blk', 'rush', 'cov', 'tkl'], LATE_K = ['arm', 'leg'];
export function youthOf(p) {
  const g = GROUP(p.pos), peak = PEAK[g] + (p.pos === 'NT' || ['LT', 'LG', 'C', 'RG', 'RT'].includes(p.pos) ? 1 : 0); let body = 0, craft = 0, late = 0;
  for (let a = p.age + 1; a <= peak; a++) { body += 0.018 * Math.min(1, (peak - a) / 4); craft += 0.012; late += 0.006; }
  for (const k of BODY_K) p[k] = r2(Math.max(0.02, p[k] - body * (k === 'stam' ? 1.3 : 1))); for (const k of CRAFT_K) p[k] = r2(Math.max(0.02, p[k] - craft * (k === 'disc' ? 0.8 : 1))); for (const k of LATE_K) p[k] = r2(Math.max(0.02, p[k] - late));
  return p;
}
export function makeMan(pos, level, rng) {
  const S = shapeOf(pos), p = { pos }, use = KEYS.filter((k) => S[k] >= 0.35 && k !== 'stam'), order = rng.shuffle(use.slice()), nUp = 1 + (rng.next() < 0.5 ? 1 : 0), nDown = 1 + (rng.next() < 0.5 ? 1 : 0), up = new Set(order.slice(0, nUp)), down = new Set(order.slice(nUp, nUp + nDown));
  for (const k of KEYS) { let v = S[k] + (rng.next() - 0.5) * 0.1; if (up.has(k)) v += 0.08 + 0.1 * rng.next(); if (down.has(k)) v -= 0.08 + 0.1 * rng.next(); p[k] = r2(Math.max(0.02, Math.min(1, v * level))); }
  p.strong = [...up]; p.weak = [...down]; qbLegs(p, rng.next()); return p;
}
// RD-4 the league's stars: a few at each position across the whole league (one to three), not a few on every team
const STAR_AT = (() => { const o = new Set(); [...new Set(SQUAD)].forEach((pos, j) => { const at = []; for (let k = 0; k < NAMES.length; k++) SQUAD.forEach((q, i) => { if (q === pos) at.push(`${k}:${i}`); }); for (const x of new RNG(j * 613 + 29).shuffle(at).slice(0, 1 + Math.floor(frac(j * 37 + 11) * 3))) o.add(x); }); return o; })();
const team = (k, name, code, stadium, shirt, pattern, mascot, w, l, gf, ga, form, run, aggr, blitz) => {
  const stars = new Set([...Array(SQUAD.length).keys()].filter((i) => STAR_AT.has(`${k}:${i}`)));
  const squad = NAMES[k].split(' ').map((n, i) => {
    const pos = SQUAD[i], S = shapeOf(pos), p = { name: n.slice(0, 10), num: NUMS[i], animal: ANIMALS[(k * 5 + i * 7 + 3) % ANIMALS.length], pos };
    Object.assign(p, makeMan(pos, stars.has(i) ? TIERS.star : TIERS.starter, new RNG(k * 7919 + i * 104729 + 17)), { pos }); p.tier = stars.has(i) ? 'star' : 'starter'; // (PR-3 RD-4 a star where the league's few are)
    p.sk = skillsOf(p, k * 31 + i); p.el = elusiveOf(p, k * 31 + i); return p;
  });
  const coach = (n) => ANIMALS[(k * 7 + n * 5 + 1) % ANIMALS.length];
  const used = Object.assign(new Set(squad.map((p) => p.num)), { names: new Set(squad.map((p) => p.name)) }), bench = benchOf(k, used), ps = squadOf(k, used);
  squad.forEach((p, i) => ageUp(p, k, i, 'squad')); bench.forEach((p, i) => ageUp(p, k, i, 'bench')); ps.forEach((p, i) => ageUp(p, k, i, 'ps'));
  squad.forEach((p, i) => { youthOf(p); p.sk = skillsOf(p, k * 31 + i); p.el = elusiveOf(p, k * 31 + i); }); for (const p of [...bench, ...ps]) { youthOf(p); p.sk = skillsOf(p, p._salt); p.el = elusiveOf(p, p._salt); delete p._salt; } // (PR-1 the young grow into their level, as a draftee does)
  return { name, code, stadium, kit: { shirt, pattern }, mascot, w, l, gf, ga, form, squad, bench, ps, coach: coach(0), oc: coach(1), dc: coach(2), run, aggr, blitz };
};
// The bench (docs/GRIDIRON.md GT-5, GT-8): the rest of the 53, best first at each position. Its first six are the backups
// a team always had, one for each group (a quarterback, a back, a receiver, a lineman each side of the ball, a defensive
// back), so whatever counts them by place still does; behind them the depth chart football carries (a third passer, a
// third back and the fullback, the fifth and sixth receivers, the second and third ends, the line's depth, the edge and
// the nose, the backers', the corners' and the safeties' depth, the long snapper). BENCH_FOR: the group each squad place
// draws its first backup from.
export const BENCH = ['QB', 'RB', 'WR', 'OL', 'DL', 'DB', 'QB', 'RB', 'FB', 'WR', 'WR', 'TE', 'TE', 'OL', 'OL', 'OL', 'DE', 'DE', 'NT', 'DT', 'OLB', 'OLB', 'MLB', 'MLB', 'CB', 'CB', 'FS', 'SS', 'LS'];
export const BENCH_FOR = SQUAD.map((pos) => (pos === 'QB' ? 0 : pos === 'RB' ? 1 : pos === 'WR' || pos === 'TE' ? 2 : ['LT', 'LG', 'C', 'RG', 'RT'].includes(pos) ? 3 : ['DE', 'DT', 'OLB', 'MLB'].includes(pos) ? 4 : ['CB', 'FS', 'SS'].includes(pos) ? 5 : -1));
// GT-8 the practice squad: sixteen who practise and do not play on the day, two at most of a position group
export const PRACTICE_SQUAD = ['QB', 'RB', 'WR', 'WR', 'TE', 'OL', 'OL', 'DE', 'DT', 'OLB', 'MLB', 'CB', 'CB', 'FS', 'WR', 'DT'];
const PRE = ['Bram', 'Cole', 'Dax', 'Fen', 'Gus', 'Hux', 'Ike', 'Jax', 'Kip', 'Lux', 'Moe', 'Nix', 'Abe', 'Bo', 'Cy', 'Dov', 'Eli', 'Flo', 'Gil', 'Hal', 'Ivo', 'Jem', 'Kit', 'Lev'], SUF = ['ley', 'ton', 'ard', 'ick', 'er', 'son', 'by', 'well', 'mont', 'stead'];
const STAND_IN = { QB: 'QB', RB: 'RB', WR: 'WR', OL: 'LG', DL: 'DT', DB: 'CB' }, OL_AT = ['C', 'RT', 'LG'];
// (the numbers each position wears, as football's are, for the depth chart: the first not already taken)
const NUM_RANGE = { QB: [1, 19], RB: [20, 49], FB: [30, 49], WR: [10, 19, 80, 89], TE: [80, 89, 40, 49], OL: [60, 79], DE: [90, 99, 50, 59], DT: [90, 99, 60, 79], NT: [90, 99, 60, 79], OLB: [40, 59], MLB: [40, 59], CB: [20, 39], FS: [20, 49], SS: [20, 49], LS: [40, 69] };
const numFor = (pos, used, salt) => { const r = NUM_RANGE[['LT', 'LG', 'C', 'RG', 'RT'].includes(pos) ? 'OL' : pos] || [1, 99]; for (let t = 0; t < 200; t++) { const pair = (t + salt) % (r.length / 2), a = r[pair * 2], b = r[pair * 2 + 1], n = a + ((salt * 7 + t * 3) % (b - a + 1)); if (!used.has(n)) { used.add(n); return n; } } return 0; };
// a man of the depth chart or the practice squad (j: his place there; f: how far below a starter, give or take)
const depthMan = (k, j, pos0, f, used, ps = false) => {
  const pos = pos0 === 'OL' ? (j < 6 ? 'LG' : OL_AT[j % 3]) : STAND_IN[pos0] && j < 6 ? STAND_IN[pos0] : pos0, S = shapeOf(pos), c = ps ? 100 + j : j;
  let name = !ps && j < 6 ? PRE[(k * 5 + j * 7) % 12] + SUF[(k + j) % 6] : null; for (let t = 0; !name || (j >= 6 || ps) && used.names?.has(name); t++) name = PRE[(k * 7 + c * 5 + 3 + t * 11) % PRE.length] + SUF[(k * 3 + c * 7 + 1 + t) % SUF.length]; (used.names ||= new Set()).add(name); // (no two on a roster the same)
  const p = { name: name.slice(0, 10), num: !ps && j < 6 ? [7, 35, 84, 68, 98, 26][j] : numFor(pos, used, k * 11 + c), animal: ANIMALS[(k * 3 + c * 5 + 7) % ANIMALS.length], pos, bench: ps ? 'PS' : pos0, ...(ps ? { ps: true } : {}) };
  if (!ps && j < 6) used.add(p.num);
  const lv = ps ? f : j < 6 ? TIERS.role : f; Object.assign(p, makeMan(pos, lv, new RNG(k * 6007 + c * 3001 + (ps ? 99991 : 0) + 5)), { pos }); p.tier = ps ? 'ps' : j < 6 ? 'role' : 'depth'; p._salt = k * 37 + c + 200;
  return p; };
const benchOf = (k, used) => BENCH.map((g, j) => depthMan(k, j, g, TIERS.depth - 0.03 + 0.1 * frac(k * 5 + j * 3), used));
const squadOf = (k, used) => PRACTICE_SQUAD.map((g, j) => depthMan(k, j, g, TIERS.ps - 0.05 + 0.1 * frac(k * 3 + j * 5), used, true));
// GL-1 GL-2 each man's age, seasons in the league and the seasons left on his contract (the starters in their prime,
// the depth younger or older, the practice squad young)
const ageUp = (p, k, i, kind) => { const f = frac(k * 41 + i * 17 + (kind === 'ps' ? 900 : kind === 'bench' ? 400 : 0)), base = kind === 'ps' ? 21 + f * 3 : kind === 'bench' ? 22 + f * 9 : 23 + f * (p.pos === 'QB' || p.pos === 'K' || p.pos === 'P' ? 13 : 9);
  p.age = Math.floor(base); p.exp = Math.max(0, p.age - 22 + (f > 0.5 ? 1 : 0)); p.yrs = 1 + Math.floor(frac(k * 13 + i * 29 + 7) * 5); return p; };
// (the season before the House: seventeen games a team)
export const GRID = [
  team(0, 'Paradise Bears', 'PAR', 'Royal Paradise Field', 'dark', 'plain', 'bear', 11, 6, 402, 341, 1, 0.5, 0.55, 0.35),
  team(1, 'Boardwalk Stags', 'BWK', 'Boardwalk Bowl', 'light', 'stripes', 'stag', 9, 8, 371, 366, 0, 0.55, 0.4, 0.3),
  team(2, 'Neon Wolves', 'NEO', 'Neon Dome', 'dark', 'sash', 'wolf', 12, 5, 418, 322, 2, 0.4, 0.6, 0.45),
  team(3, 'Marina Crocodiles', 'MAR', 'Marina Park', 'light', 'hoops', 'crocodile', 7, 10, 330, 377, -1, 0.6, 0.35, 0.25),
  team(4, 'Canyon Condors', 'CAN', 'Canyon Stadium', 'dark', 'halves', 'condor', 8, 9, 352, 361, 0, 0.45, 0.5, 0.4),
  team(5, 'Velvet Panthers', 'VEL', 'Velvet Field', 'light', 'plain', 'panther', 10, 7, 380, 349, 1, 0.65, 0.3, 0.2),
  team(6, 'Mesa Scorpions', 'MES', 'Mesa Memorial', 'dark', 'stripes', 'scorpion', 6, 11, 318, 392, -2, 0.4, 0.65, 0.5),
  team(7, 'Harbor Hawks', 'HAR', 'Harbor Field', 'light', 'sash', 'hawk', 9, 8, 364, 358, 0, 0.35, 0.45, 0.35),
  team(8, 'Copper Rams', 'COP', 'Copper Coliseum', 'dark', 'hoops', 'ram', 10, 7, 376, 340, 1, 0.7, 0.4, 0.3),
  team(9, 'Lagoon Sharks', 'LAG', 'Lagoon Stadium', 'light', 'halves', 'shark', 5, 12, 301, 410, -1, 0.5, 0.55, 0.3),
  team(10, 'Glacier Ravens', 'GLA', 'Glacier Field', 'dark', 'plain', 'raven', 8, 9, 345, 355, 0, 0.45, 0.45, 0.55),
  team(11, 'Sunset Stallions', 'SUN', 'Sunset Bowl', 'light', 'stripes', 'stallion', 7, 10, 339, 371, -1, 0.55, 0.5, 0.25),
  // GT-7 the league grown to twenty-four: twelve more, from the land round the House (its hills and plains, its peaks
  // and pines, its terraces, springs and fields, its hedges, paddies, canals and reefs), each with an animal of its own
  team(12, 'Burrow Hills Jackrabbits', 'BUR', 'Burrow Hills Bowl', 'light', 'plain', 'jackrabbit', 9, 8, 359, 350, 0, 0.5, 0.45, 0.3),
  team(13, 'Veld Rhinos', 'VLD', 'Vast Veld Park', 'dark', 'stripes', 'rhino', 10, 7, 372, 344, 1, 0.55, 0.5, 0.3),
  team(14, 'Pasture Bison', 'PAS', 'Pasture Plains Field', 'dark', 'plain', 'bison', 11, 6, 389, 331, 1, 0.7, 0.35, 0.25),
  team(15, 'Morning Peaks Gorillas', 'PKS', 'Morning Peaks Stadium', 'dark', 'hoops', 'gorilla', 8, 9, 351, 360, 0, 0.6, 0.55, 0.45),
  team(16, 'Frigid Pines Boars', 'FRG', 'Pine Sanctuary Field', 'light', 'halves', 'boar', 6, 11, 312, 388, -1, 0.65, 0.6, 0.5),
  team(17, 'Terrace Cougars', 'TER', 'Parched Terrace Bowl', 'light', 'sash', 'cougar', 9, 8, 366, 362, 0, 0.4, 0.5, 0.35),
  team(18, 'Wellspring Cobras', 'WEL', 'Wellspring Park', 'light', 'stripes', 'cobra', 7, 10, 334, 369, -1, 0.45, 0.4, 0.3),
  team(19, 'Blossom Field Hornets', 'BLO', 'Fragrant Blossom Field', 'dark', 'sash', 'hornet', 8, 9, 347, 352, 0, 0.35, 0.6, 0.55),
  team(20, 'Bramble Bulls', 'BRB', 'Barbed Bramble Arena', 'dark', 'halves', 'bull', 12, 5, 405, 329, 2, 0.6, 0.65, 0.4),
  team(21, 'Paddy Falcons', 'PDY', 'Sodden Paddy Field', 'light', 'hoops', 'falcon', 5, 12, 298, 401, -2, 0.5, 0.3, 0.25),
  team(22, 'Reed Canal Mallards', 'CNL', 'Sunken Reed Stadium', 'light', 'plain', 'mallard', 10, 7, 368, 346, 1, 0.4, 0.4, 0.35),
  team(23, 'Coral Bath Marlins', 'CRL', 'Coral Bath Coliseum', 'dark', 'stripes', 'marlin', 7, 10, 328, 372, -1, 0.6, 0.35, 0.3),
];
GRID.forEach(nameable); // (a team's place and name as Build mode has them: clubnames.js)
