// The House's commercials on the Sports Book TVs: a break card, then three spots, each AD_EACH seconds of cut-together
// shots made from the game's own things (its dice, chips, drinks, packs, jackets and wallets, the sports on the
// Book's TVs) and ending on the brand's logo (content/brands.js, the same one that signs its room). One spot each:
//   0 the Lounge       a pour, the drinks dressed over the top (umbrellas, cherries, a sugar rim, fire), Diamond Drop
//   1 the Diesmith     a molten pool lighting the foundry, dice dropped in to melt, the cast slammed shut, a super die
//   2 Chip Exchange    towers of chips close up, chips raining onto the stacks, one spinning down, the tiers' board
//   3 Trick Trader     a foil pack, torn open, its tricks flying out, a rare pull, the fan
//   4 Dice Shop        one die tumbling, dozens poured out, every one a six, the shelves, boxcars
//   5 Coat Check       the coats going round, the claim ticket, the bell, held and won back
//   6 Gift Shop        the jacket rack, the wallet wall, a jacket turning, a wallet opening, the exit
//   7 Dodgy Corner     rain on the corner, a torch finding what was dropped, a closer look, finders keepers
//   8 Royal Paradise   the sea at sunrise, the tower, the pool, the games and the tables, the trip planned and booked
//   9 Penthouse Suite  the lift going up, the doors opening on the skyline, a toast, the key, fireworks
//  10 Sports Book      a coin turning over, gold raining and stacking over the games, cut to the beat, the board
//  11 Paradise Casino  the whole House cut to a beat: roll, stack, sip, rip, bet, win; then the sign
// commercial(scr, b, k, sec) draws a break (b: { ads, dur }) at k (0 … 1) through it.
import { shotNote } from '../intents.js';
import * as D from '../../data.js';
import { t } from '../../text.js';
import { AD_CARD, AD_EACH } from '../../sport/packing.js';
import { brandOfAd } from '../../content/brands.js';
import {
  SW, SH, W, E, S, K, H, M, camera, field, glow, pool, vignette, rays, shimmer, sparkle, twinkles, rotM, mulM, litTone, stage, disc3, box3, pt,
  stamp, words, slam, burst, polyFill, lowerThird, logo, run, shake, ripple, letterbox, inset, span, easeOut, easeIn, easeIo, backOut, lerp, rnd, rankOf, toneAt, bay,
} from './adkit.js';
import { fontPixels } from '../brand.js';
import * as STN from '../station.js';
import { screen } from '../pix.js';
import { costly, soon } from './soon.js';
import { airReel, drawReels, wantReel, loadReels } from './adreel.js';
import { shoot, prop, vfov } from './filmed.js';
import { jacketSpec, walletSpec } from '../gear.js';
import { trickItem } from '../trickcard.js';
import { h } from '../core.js';
import { drinkLook, packLook } from '../../content/finishes.js';

const say = (n, k) => t(`tv.ad.${n}.${k}`);
// Each spot's voice: the face its words are set in, to suit its tone (content/assets.js FONTS). The Lounge a cocktail
// script; the foundry engraved capitals; the Exchange a deco marquee; the Trick Trader's quiet story in thin deco; the
// Dice Shop loud inline; the Coat Check deco; the jackets a fashion script; Dodgy Corner blackletter; the hotel a
// holiday script; the Penthouse formal; the Book varsity; the Casino the marquee; the wallets engraved.
const VOICE = ['cocktail', 'engraved', 'marquee', 'deco', 'inline', 'deco', 'formal', 'club', 'script', 'formal', 'varsity', 'marquee', 'engraved'];
const up = (s) => String(s).toUpperCase();

// ---------- grounds ----------
// the plane y = 0 seen through a camera: f(x, z, dist) → a level for each pixel that sees it (else sky(x, y))
function ground(scr, cam, f, sky = null) {
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const a = (x + 0.5 - cam.cx) / cam.F, b = -(y + 0.5 - cam.cy) / cam.F, d = [cam.f[0] + cam.r[0] * a + cam.u[0] * b, cam.f[1] + cam.r[1] * a + cam.u[1] * b, cam.f[2] + cam.r[2] * a + cam.u[2] * b];
    let v = null; if (d[1] < -1e-4) { const k = -cam.at[1] / d[1]; v = f(cam.at[0] + d[0] * k, cam.at[2] + d[2] * k, k); }
    if (v == null && sky) v = sky(x, y); if (v != null) scr.px[y * SW + x] = toneAt(v + bay(x, y));
  }
}
// casino felt under a lamp: dark, a pool of light, its weave
const felt = (cx = 0, cz = 0, r = 9) => (x, z, d) => 3.9 - 1.9 * Math.max(0, 1 - Math.hypot(x - cx, z - cz) / r) + ((Math.floor(x * 3) + Math.floor(z * 3)) & 1) * 0.25 + Math.min(1, d / 60);
// a dark room with points of light out of focus (bokeh)
function bokeh(scr, u, seed = 1, base = 4.6) {
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => base - (1 - y / SH) * 0.6);
  for (let i = 0; i < 14; i++) { const x = (rnd(seed + i) * 190 - 15 + u * (4 + rnd(i) * 6)) % 190 - 15, y = rnd(seed * 7 + i) * 80, r = 4 + rnd(i * 3) * 7; pool(scr, Math.round(x), Math.round(y), r, r, -1.4 - rnd(i) * 0.8); }
}
// a sweep of studio backdrop: a gradient falling away from a lit middle
const sweep = (scr, cx = 80, cy = 50, lift = 2.2, base = 4.8) => field(scr, 0, 0, SW - 1, SH - 1, (x, y) => base - lift * Math.max(0, 1 - Math.hypot((x - cx) / 90, (y - cy) / 70)));
// a shelf seen square on: its board, lit along its lip
const shelf = (scr, x, y, w) => { scr.rect(x, y, w, 3, S); scr.rect(x, y, w, 1, H); scr.rect(x, y + 3, w, 1, K); glow(scr, x, y + 4, x + w - 1, y + 8, (i, j) => 1.4 - (j - y - 4) * 0.3); };

// ---------- things ----------
// the game's own dice (ui/dice3d.js), filmed: every shape it rolls (d4 … d20), in its materials. size: how big (a d6 of
// size 1 about as big as a cube two across); the nth die of its kind in the shot
const TYPES = Object.keys(D.DICE), MATS = Object.keys(D.MATERIALS);
const die = (type, mat, at, m, size = 1, n = 0) => ({ spec: { die: { type, mat }, n }, at, m, scale: size * 1.7 });
const film = (cam) => ({ at: cam.at, look: cam.look, fov: vfov(cam.fov) }); // (a TV camera's shot, as the film camera takes it)
const view = (at, look, fov) => ({ at, look, fov }); // (where a filmed shot is from: the TV camera's angle, across)
// a die thrown: from (xs, zs) to rest at (xt, zt), turning (nx, nz whole turns) to sit square, six up; launched at t0,
// from h0 up. → [position, turn]
function thrown(u, o) {
  const tt = Math.max(0, u - o.t0), e = 1 - Math.exp(-2.4 * tt), g = 46, s = o.s ?? 1;
  let h = 0, v = Math.sqrt(2 * g * o.h0), left = tt; const fall = Math.sqrt((2 * o.h0) / g);
  if (left < fall) h = o.h0 - 0.5 * g * left * left; else { left -= fall; v *= 0.42; while (v > 0.6) { const air = (2 * v) / g; if (left < air) { h = v * left - 0.5 * g * left * left; break; } left -= air; v *= 0.42; } }
  return [[lerp(o.xs, o.xt, e), s + Math.max(0, h), lerp(o.zs, o.zt, e)], rotM(Math.PI * 2 * o.nx * e, o.yaw + o.spin * (1 - Math.exp(-3 * tt)), Math.PI * 2 * o.nz * e)];
}
// a pour of dice: n of them, landing over a w × d patch
const pourOf = (n, seed, w = 18, d = 12, from = -14) => Array.from({ length: n }, (_, i) => { const r = (k) => rnd(seed + i * 17 + k), xt = (i % 8) * (w / 7.5) - w / 2 + (r(1) - 0.5) * 1.2, zt = Math.floor(i / 8) * (d / 5) - d / 2 + 2 + (r(2) - 0.5) * 1.2;
  return { xs: from + r(3) * 4, zs: zt - 2 + r(4) * 2, xt, zt, h0: 4 + r(5) * 4, t0: i * 0.035, nx: 2 + Math.floor(r(6) * 3), nz: 1 + Math.floor(r(7) * 3), yaw: r(8) * 6, spin: 4 + r(9) * 6, s: 0.8, type: TYPES[i % TYPES.length], mat: r(10) < 0.55 ? 'plastic' : MATS[Math.floor(r(11) * 7)] }; });
// a chip: its tone, its edge spots, its inlay
const CHIPS = [[W, S], [E, W], [S, W], [M, H], [H, K], [K, H]];
function chip(st, p, m, kind, o = {}) { const [c, sp] = CHIPS[kind % CHIPS.length]; disc3(st, p, 1.6, 0.34, m, { n: 18, rim: (i) => (i % 3 === 0 ? sp : c), top: c, inlay: sp === K ? M : darker1(c), spots: 6, floor: o.floor }); }
const darker1 = (c) => toneAt(rankOf(c) + 1);
// a gold coin, in 3D: a face with a raised ring, a reeded rim
const coin3 = (st, p, m, r = 1.4) => disc3(st, p, r, r * 0.16, m, { n: 22, rim: (i) => (i % 2 ? H : E), top: H, inlay: W });
// a coin flat to the picture, turning (spin: its angle about its upright axis), r its radius → the pixels it took
function coin2(scr, x, y, r, spin, mask) {
  const c = Math.cos(spin), rx = Math.max(0.6, Math.abs(c) * r), edge = Math.max(1, Math.round(r * 0.22 * Math.abs(Math.sin(spin))));
  const put = (px, py, tone) => { if (px < 0 || py < 0 || px >= SW || py >= SH) return; scr.px[py * SW + px] = tone; if (mask) mask[py * SW + px] = 1; };
  for (let j = -r; j <= r; j++) { const hw = rx * Math.sqrt(Math.max(0, 1 - (j * j) / (r * r))), x0 = Math.round(x - hw), x1 = Math.round(x + hw);
    for (let i = x0 - edge; i < x0; i++) put(i, Math.round(y + j), E);
    for (let i = x0; i <= x1; i++) { const rel = hw ? (i - x) / hw : 0, ring = Math.abs(Math.hypot(rel, j / r) - 0.7) < 0.12; put(i, Math.round(y + j), ring ? W : rel < -0.3 && j < 0 ? W : rel > 0.5 ? E : H); }
    put(x0 - edge - 1, Math.round(y + j), K); put(x1 + 1, Math.round(y + j), K); }
  for (let i = Math.round(x - rx - edge); i <= Math.round(x + rx); i++) { put(i, Math.round(y - r - 1), K); put(i, Math.round(y + r + 1), K); }
}

function star(scr, x, y, r, c, u = 0) { const p = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2 + Math.sin(u * 2) * 0.1, rr = i % 2 ? r * 0.45 : r; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } polyFill(scr, p.map(([a, b]) => [x + (a - x) * 1.3, y + (b - y) * 1.3]), K); polyFill(scr, p, c); }
// a trick card, square on (flip: its turn, the back shown past a quarter), its trick's name
function card(scr, cx, cy, s, name, flip = 0, lit = false) {
  const c = Math.cos(flip), w = Math.max(1, Math.round(22 * s * Math.abs(c))), h = Math.round(31 * s), x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  scr.rect(x - 1, y - 1, w + 2, h + 2, K);
  if (c < 0) { scr.rect(x, y, w, h, S); for (let j = 2; j < h - 2; j += 3) scr.rect(x + 2, y + j, Math.max(0, w - 4), 1, M); return; }
  scr.rect(x, y, w, h, lit ? W : H); scr.rect(x + 1, y + 1, Math.max(0, w - 2), Math.round(h * 0.55), lit ? H : E); star(scr, cx, y + Math.round(h * 0.3), Math.round(5 * s * Math.abs(c)), lit ? W : H);
  if (w > 12) { const p = fontPixels(name, 'script', Math.max(5, Math.round(5 * s)), K); stamp(scr, p, cx, y + Math.round(h * 0.78), { centre: true, scale: Math.min(1, (w - 2) / p.w), shadow: false, outline: false }); }
}

// ---------- the sports on the Book's TVs, as backdrops ----------
// built when first wanted (a moment of play in each, from the sports' own broadcasts); a stadium stands in till then
const SPORTS = {}, BACK = screen(SW, SH); let asked = false;
function wantSports() {
  if (asked) return; asked = true;
  const pick = (bc) => { const b = bc.beats.find((x) => x.t > bc.total * 0.22 && !['ad', 'desk', 'pre', 'card', 'talk', 'stats', 'final', 'walk', 'intro', 'rounddesk', 'roundstats'].includes(x.scene ?? x.kind) && !['ad', 'desk', 'pre', 'walk'].includes(x.kind)); return b ? b.t : bc.total * 0.3; };
  const odds = [{ p: 0.55 }, { p: 0.45 }];
  // (each game played once, a slice at a time, ui/channels/soon.js: never inside the frame that first asks for it)
  const made = (key, build) => soon(`ads:${key}`, build, (v) => { SPORTS[key] = v; }), gone = (key) => () => { SPORTS[key] = null; };
  Promise.all([import('./globall.js'), import('../../sport/globall.js'), import('../../content/clubs.js')]).then(([C, G, L]) => made('globall', () => { const bc = costly('ads:globall', () => G.broadcast(G.script(11, odds))); return { ch: C.globallChannel(bc, { clubs: [0, 1], records: [[L.CLUBS[0].w, L.CLUBS[0].l], [L.CLUBS[1].w, L.CLUBS[1].l]], forms: [L.CLUBS[0].form, L.CLUBS[1].form] }), at: pick(bc) }; })).catch(gone('globall'));
  const team = (chan, sport, content, list, key) => Promise.all([import(chan), import(sport), import(content)]).then(([C, G, L]) => made(key, () => { const T = L[list], bc = costly(`ads:${key}`, () => G.broadcast(G.script(5, odds.map((o, i) => ({ ...o, team: i }))))); return { ch: C[`${key}Channel`](bc, { teams: [0, 1], records: [0, 1].map((i) => [T[i].w, T[i].l]), forms: [0, 1].map((i) => T[i].form) }), at: pick(bc) }; })).catch(gone(key));
  team('./kickball.js', '../../sport/kickball.js', '../../content/teams.js', 'TEAMS', 'kickball');
  team('./dribblehoops.js', '../../sport/dribblehoops.js', '../../content/hoopteams.js', 'HOOPS', 'dribblehoops');
  Promise.all([import('./packing.js'), import('../../sport/packing.js')]).then(([C, P]) => made('packing', () => { const a = D.PACKERS[3], b = D.rivalsOf(a)[0], bc = costly('ads:packing', () => P.broadcast(P.script(9, odds))); return { ch: C.packingChannel(bc, { names: [a.name, b.name], animals: [a.animal, b.animal], records: [[3, 1], [2, 2]] }), at: pick(bc) + 6 }; })).catch(gone('packing'));
}
// (whether every sport the spots show is in: each made, or failed and stood in for for good)
const sportsIn = () => ['globall', 'kickball', 'dribblehoops', 'packing'].every((k) => k in SPORTS);
// a moment of a sport at second u of the shot (a stadium under its lights until the sport is ready)
function sport(scr, key, u) {
  wantSports(); const s = SPORTS[key];
  if (s) { try { s.ch.draw(BACK, s.at + u); scr.px.set(BACK.px); return; } catch { SPORTS[key] = null; } } // (on a picture of its own: what its game notes of itself stays its own)
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => (y < 50 ? 4.4 - (rnd(x * 3 + y * 7 + Math.floor(u * 8)) < 0.08 ? 3 : 0) : 3 - (y - 50) / 60));
  for (const lx of [24, 136]) { pool(scr, lx, 14, 18, 10, -2.5); scr.rect(lx - 6, 10, 13, 6, W); }
}

// ---------- the end card: the logo on its own ground, its line under it ----------
function endCard(scr, n, u, d, ground = 'rays') {
  const id = brandOfAd(n);
  if (ground === 'rays') { field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 4.9 - 1.8 * Math.max(0, 1 - Math.hypot((x - 80) / 110, (y - 48) / 60))); rays(scr, 80, 46, 14, u * 0.35, -1); }
  else if (ground === 'stage') { sweep(scr, 80, 40, 2.6); scr.rect(0, 86, SW, SH - 86, K); glow(scr, 20, 86, 140, 96, (x, y) => -1.5 * (1 - (y - 86) / 10)); }
  else { field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - ((x + y * 2 + u * 40) % 40 < 20 ? 0.8 : 0)); }
  twinkles(scr, 7, 8, 6, 152, 80, u, n * 11);
  const L = logo(scr, id, 80, 45, 132, u, 0.1);
  const k = span(u, 0.7, 1.2), line = up(say(n, 'line')), p = fontPixels(line, 'display', 6, H);
  if (k > 0) { const cut = Math.round(p.w * k); stamp(scr, { w: cut, h: p.h, px: Uint8Array.from({ length: cut * p.h }, (_, i) => p.px[Math.floor(i / cut) * p.w + (i % cut)]) }, 80 - Math.round(p.w / 2), 84, { shadow: 1 }); }
  if (L) { scr.rect(80 - Math.round(64 * easeOut(span(u, 0.5, 0.9))), 80, Math.round(128 * easeOut(span(u, 0.5, 0.9))), 1, M); }
  const hk = span(u, d - 0.9, d - 0.5); if (hk > 0) { const p2 = fontPixels(up(t('title.hotel')), 'display', 5, M); stamp(scr, p2, 80, 107, { centre: true, shadow: false }); }
}

// ---------- the spots ----------
// each: a list of shots ({ d, draw(scr, u, k), cut }), adding up to AD_EACH seconds (the last one stretches to fit)
const SPOTS = [];
const spot = (n, shots) => { SPOTS[n] = shots; };

// 0 · The Lounge
// the drinks as the game makes them (content/finishes.js drinkLook), filmed (ui/channels/filmed.js); a look's own
// settings changed for the shot (more, as its look in Build mode takes them), at a fill (0 … 1)
const DRINK = (id) => D.DRINKS.find((d) => d.id === id) || D.DRINKS[0];
const drinkSpec = (id, more = {}, fill = 1) => ({ kind: 'drink', look: drinkLook({ ...DRINK(id), look: { ...(DRINK(id).look || {}), ...more } }), notes: Math.round(fill * 100) });
const BAR_Y = -(44 - 23) / 18; // (where a drink's foot stands: the bar top)
const bar = () => { const r = prop('bar'); return r ? [{ root: r, at: [0, BAR_Y, 0] }] : []; };
// the Paradise Special dressed a piece at a time: bare, then its umbrella, its cherries, a sugar rim, its starfish
const DRESSED = [{ pick: 'none', skewer: [], toy: 'none' }, { skewer: [], toy: 'none' }, { toy: 'none' }, { toy: 'none', crust: 'sugar' }, { crust: 'sugar' }];
// the lounge's wall: its TVs on, the games going (the Book's own sports), the bottles lit on the shelf under them
function loungeWall(scr, u) {
  bokeh(scr, u, 4, 4.6); ['globall', 'kickball', 'dribblehoops'].forEach((key, i) => { const x = 10 + i * 50, y = 5; pool(scr, x + 21, y + 18, 34, 24, -1.2); scr.rect(x - 3, y - 3, 50, 39, S); scr.rect(x - 3, y - 3, 50, 1, M); inset(scr, (sub) => sport(sub, key, u + i * 7), x, y, 44); scr.rect(x + 18, y + 36, 8, 2, K); });
  for (let i = 0; i < 12; i++) { const x = 4 + i * 13, h = 8 + (i % 3) * 3; scr.rect(x, 58 - h, 6, h, S); scr.rect(x + 2, 58 - h - 4, 2, 5, S); scr.rect(x + 1, 58 - h + 2, 1, h - 4, i % 2 ? H : M); }
  shelf(scr, 0, 58, SW);
}
// the finest selection, going round on a turntable: every drink the Lounge pours, the one at the front named
const SELECTION = ['special', 'royal', 'diamond', 'juice', 'coffee', 'tea', 'soda'];
spot(0, [
  { d: 2.4, draw(scr, u) { // in the lounge: the games on over the bar, a round of the House's drinks slid in along it
    loungeWall(scr, u);
    shoot(scr, [...bar(), ...['soda', 'juice', 'special', 'royal'].map((id, i) => ({ spec: drinkSpec(id), at: [-2.7 + i * 1.8 + (1 - easeOut(span(u, i * 0.16, i * 0.16 + 0.6))) * 10, 0, 0], turn: [0, u * 30 + i * 40, 0] }))], { at: [0.3, 0.2, 11.5 - u * 0.6], look: [0, 1.45, 0], fov: 30 }, u);
    burst(scr, 132, 100, 24, 12, u, 1.2, say(0, 'c1'), { font: VOICE[0], px: 8 });
  } },
  { d: 2.4, cut: 'whip', draw(scr, u) { // the finest selection
    sweep(scr, 80, 46, 2.6, 4.9); rays(scr, 80, 70, 14, u * 0.3, -0.7, 0, 0, SW - 1, 80); const n = SELECTION.length, spin = u * 0.9 + 0.3;
    shoot(scr, [...bar(), ...SELECTION.map((id, i) => { const a = (i / n) * Math.PI * 2 + spin; return { spec: drinkSpec(id), at: [Math.sin(a) * 2.6, 0, Math.cos(a) * 2.6], turn: [0, (a * 180) / Math.PI, 0] }; })], { at: [0, 2.6, 10.2], look: [0, -0.3, 0], fov: 32 }, u);
    const front = SELECTION[Math.round(((-spin / (Math.PI * 2)) * n % n + n) % n) % n], d = DRINK(front);
    slam(scr, say(0, 'c4'), 'cocktail', 10, 80, 12, u, 0.2); lowerThird(scr, `${d.name.toUpperCase()} · ${up(d.verb)}`, u, 0.5, 2.4, 98);
  } },
  { d: 1.6, cut: 'flash', draw(scr, u) { // the pour: a tall one filling, close
    sweep(scr, 70, 50, 2.4, 4.9); const fill = Math.max(0.1, Math.round(easeOut(span(u, 0.05, 1.3)) * 9) / 10), lv = BAR_Y + ((44 - 40 + fill * (40 - 5 - 3.2)) / 18), d0 = DRINK('soda');
    const pour = u < 1.35 && prop('pour', d0.color) ? [{ root: prop('pour', d0.color), at: [0.12, 3.2, 0], scale: [1, 3.2 - lv, 1] }] : [];
    shoot(scr, [...bar(), { spec: drinkSpec('soda', {}, fill), at: [0, 0, 0], turn: [0, 20 + u * 25, 0] }, ...pour], { at: [0.6, 0.9, 6 - u * 0.6], look: [0, 0.5, 0], fov: 36 }, u);
    words(scr, d0.name.toUpperCase(), 'cocktail', 9, 128, 24, { shadow: 2 });
  } },
  { d: 1.8, cut: 'zoom', draw(scr, u) { // over the top: the Paradise Special dressed piece by piece, each called out, turning
    sweep(scr, 80, 40, 2.8); rays(scr, 80, 60, 10, u * 0.4, -0.6, 0, 0, SW - 1, 95);
    const stage = Math.min(4, Math.floor(u / 0.42)); shoot(scr, [...bar(), { spec: drinkSpec('special', DRESSED[stage]), at: [0, 0, 0], turn: [0, u * 50, 0] }], { at: [0, 1.4, 4.4], look: [0, 0.25, 0], fov: 34 }, u);
    ['c2', 'c5', 'c6', 'c7'].forEach((c, i) => slam(scr, say(0, c), VOICE[0], 9, i % 2 ? 120 : 40, 22 + (i > 1 ? 72 : 0), u, 0.42 * (i + 1), { until: 0.42 * (i + 2) + (i === 3 ? 1 : 0) }));
  } },
  { d: 1.4, cut: 'whip', draw(scr, u) { // fire: the Royal Blend, alight, low and close
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5.2 - Math.max(0, 1 - Math.hypot(x - 80, y - 40) / 60) * 1.6);
    shoot(scr, [...bar(), { spec: drinkSpec('royal', { steam: true, steamStyle: 'flame', steamHeight: 1.4 }), at: [0, 0, 0], turn: [0, 30 + u * 20, 0] }], { at: [0.2, 0, 5.2 - u * 0.3], look: [0, 1.1, 0], fov: 42 }, u);
    slam(scr, say(0, 'c3'), VOICE[0], 12, 80, 14, u, 0.25); shake(scr, u, 0.25, 0.3, 3);
  } },
  { d: 2.4, cut: 'flash', draw(scr, u, k) { endCard(scr, 0, u, 2.4, 'stage'); } },
]);

// 1 · The Diesmith
const POOL_Y = 92;
// molten metal: a dark crust turning over, bright where it cracks
const lava = (x, y, u) => { const n = Math.sin(x * 0.55 + u * 2.2) + Math.sin(y * 0.8 - u * 2.8 + x * 0.25) + Math.sin((x - y) * 0.33 + u * 3.4); return n > 1.1 ? 0.1 : n > 0.4 ? 1 : 2.1 + n * 0.25; };
// the foundry by the light of its pool: dark walls lit from below, chains, embers rising, the pool turning over
function foundry(scr, u, near = 1) {
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5.2 - 3.4 * Math.max(0, 1 - Math.hypot((x - 80) / 110, (y - POOL_Y) / 75)) - (Math.sin(u * 13) * 0.15));
  for (const cx of [26, 52, 112, 138]) for (let y = 0; y < 40 + (cx % 3) * 8; y += 3) { scr.rect(cx, y, 2, 2, K); scr.set(cx, y + 2, S); }
  const rx = 58 * near, ry = 13 * near;
  field(scr, 80 - rx, POOL_Y - ry, 80 + rx, POOL_Y + ry, (x, y) => { const d = ((x - 80) / rx) ** 2 + ((y - POOL_Y) / ry) ** 2; if (d > 1) return null; return d > 0.86 ? 2.6 : lava(x * 0.6, y * 1.6, u) + d * 0.6; });
  scr.ellipse(80, POOL_Y + ry + 2, rx + 4, 4, K); scr.rect(0, POOL_Y + ry + 4, SW, SH, K); glow(scr, 0, POOL_Y + ry + 4, SW - 1, SH - 1, (x, y) => -1.5 * Math.max(0, 1 - Math.abs(x - 80) / 90) * (1 - (y - POOL_Y - ry) / 20));
  for (let i = 0; i < 16; i++) { const p = (u * 0.5 + rnd(i)) % 1, x = 80 + (rnd(i * 5) - 0.5) * 110 + Math.sin(u * 3 + i) * 4, y = POOL_Y - p * 90; scr.set(Math.round(x), Math.round(y), p < 0.5 ? W : H); }
  ripple(scr, 30, POOL_Y - ry, u, 1, 0.5);
}
// the cast's two halves, gap apart either side of the middle: lit(side, x0) → each one's light; more(side, x0): what else is on it
function casts(scr, gap, lit, more = null) { for (const side of [-1, 1]) { const x0 = side < 0 ? 80 - gap - 70 : 80 + gap; scr.rect(x0, 26, 70, 70, K); field(scr, x0 + 1, 27, x0 + 68, 94, lit(side, x0)); more?.(side, x0); } }
spot(1, [
  { d: 2.0, draw(scr, u) { foundry(scr, u); slam(scr, say(1, 'c1'), 'engraved', 9, 80, 24, u, 0.5); letterbox(scr, 10); } },
  { d: 2.2, cut: 'whip', draw(scr, u) { // dice dropped in: a splash each, sinking, glowing as they go
    const cam = camera([0, 3.4, 12], [0, 1, 0], 1.05);
    ground(scr, cam, (x, z) => { const r = Math.hypot(x * 0.8, z * 1.3); return r > 8.6 ? 4.2 - Math.max(0, 1 - (r - 8.6) / 4) * 1.6 : r > 8 ? 2.6 : lava(x * 2.2, z * 3, u); }, (x, y) => 5.1 - Math.max(0, (y - 10) / 40) * 2.6);
    for (const cx of [20, 46, 118, 142]) for (let y = 0; y < 28; y += 3) { scr.rect(cx, y, 2, 2, K); scr.set(cx, y + 2, S); }
    const drops = [[-3, 0.15, 'd20'], [1.5, 0.55, 'd6'], [-0.5, 0.95, 'd12'], [3.4, 1.3, 'd8']], cast = [];
    drops.forEach(([x, at, type], i) => { const fall = u - at; if (fall < 0) return; const land = 0.38, y = fall < land ? 9 - (fall / land) ** 2 * 9 + 1 : 1 - (fall - land) * 1.4; if (y < -1.4) return;
      cast.push(die(type, i % 2 ? 'metal' : 'plastic', [x, y, (i % 2) * 1.5 - 1], rotM(fall * 3 + i, fall * 2, fall * 4 * (i % 2 ? 1 : -1)), 0.95, i)); });
    shoot(scr, cast, { ...film({ at: [0, 3.4, 12], look: [0, 1, 0], fov: 1.05 }), floor: 0 }, u); // (under the surface: gone into the pool)
    drops.forEach(([x, at], i) => { const s = u - at - 0.38; if (s > 0 && s < 1.2) pool(scr, ...(pt(cam, [x, 0, (i % 2) * 1.5 - 1]) || [-99, -99]).slice(0, 2).map(Math.round), 14, 5, -1.6 * (1 - s / 1.2)); }); // (where one went in, the pool flares)
    drops.forEach(([x, at], i) => { const s = u - at - 0.38; if (s < 0 || s > 0.6) return; for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2, v = 2 + rnd(j + i) * 2, p = pt(cam, [x + Math.cos(a) * v * s * 1.6, Math.max(0, 6 * s - 14 * s * s) * (1 + rnd(j)), (i % 2) * 1.5 - 1 + Math.sin(a) * v * s]); if (p) scr.rect(Math.round(p[0]), Math.round(p[1]), 2, 2, j % 3 ? W : H); }
      for (let j = 0; j < 24; j++) { const a = (j / 24) * Math.PI * 2, p = pt(cam, [x + Math.cos(a) * s * 4, 0, (i % 2) * 1.5 - 1 + Math.sin(a) * s * 4]); if (p) scr.set(Math.round(p[0]), Math.round(p[1]), W); } });
    ripple(scr, 0, 50, u, 1, 0.4);
  } },
  { d: 1.8, cut: 'cut', draw(scr, u) { // the pour into the cast
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - 3.2 * Math.max(0, 1 - Math.hypot((x - 84) / 80, (y - 86) / 60)) - Math.max(0, 1 - Math.hypot((x - 60) / 40, (y - 28) / 20)) * 1.6);
    const tilt = easeOut(span(u, 0, 0.5)) * 0.7, lx = 54, ly = 30; // (the ladle)
    polyFill(scr, [[lx - 22, ly - 4], [lx + 14, ly - 4 - tilt * 14], [lx + 12, ly + 10 - tilt * 10], [lx - 18, ly + 12]], K); polyFill(scr, [[lx - 20, ly - 2], [lx + 12, ly - 2 - tilt * 14], [lx + 10, ly + 8 - tilt * 10], [lx - 16, ly + 10]], S); scr.rect(lx - 50, ly - 2, 30, 3, S);
    polyFill(scr, [[lx - 18, ly - 1], [lx + 11, ly - 1 - tilt * 14], [lx + 11, ly + 1 - tilt * 12], [lx - 18, ly + 2]], W);
    const sx = lx + 12, sy = ly - tilt * 12; if (u > 0.4 && u < 1.6) for (let y = Math.round(sy); y < 84; y++) { const w = 2 + Math.round(Math.abs(Math.sin(y * 0.5 + u * 20))), x = sx + (y - sy) * 0.18 + Math.sin(y * 0.3 + u * 15); scr.rect(Math.round(x - w / 2), y, w, 1, (y + Math.floor(u * 30)) % 4 ? W : H); }
    scr.rect(56, 84, 64, 36, K); scr.rect(58, 86, 60, 34, S); scr.rect(58, 86, 60, 1, M); for (let x = 60; x < 116; x += 8) scr.rect(x, 90, 1, 28, M); // (the cast)
    const lvl = span(u, 0.5, 1.6); scr.rect(70, 86, 36, 6, K); if (lvl > 0) { field(scr, 71, 91 - Math.round(lvl * 4), 104, 91, (x, y) => lava(x, y * 2, u) * 0.6); scr.rect(72, 91 - Math.round(lvl * 4), 32, 1, W); }
    pool(scr, 88, 86, 50, 24, -1.6); for (let i = 0; i < 10; i++) { const p = (u * 2 + rnd(i)) % 1; scr.set(Math.round(88 + (rnd(i * 3) - 0.5) * 40 * p), Math.round(84 - Math.sin(p * Math.PI) * 18), W); }
    lowerThird(scr, say(1, 'c3'), u, 0.3, 1.8, 100);
  } },
  { d: 1.2, cut: 'cut', draw(scr, u) { // the cast slammed shut
    field(scr, 0, 0, SW - 1, SH - 1, () => 4.7); const k = easeIn(span(u, 0, 0.3)), gap = Math.round((1 - k) * 70);
    casts(scr, gap, (side, x0) => (x, y) => 3.2 + (y - 27) / 50 + (side > 0 ? 0.5 : 0) - (Math.abs(x - 80) < 20 + gap ? 0.4 : 0), (side, x0) => { scr.rect(x0 + 1, 27, 68, 1, H);
      const fx = side < 0 ? x0 + 69 : x0; for (let y = 40; y < 82; y += 1) scr.set(fx, y, y % 2 ? W : H); for (let b = 0; b < 4; b++) scr.disc(x0 + 10 + (b % 2) * 50, 34 + Math.floor(b / 2) * 52, 2, M); });
    if (u > 0.3) { for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, l = 10 + rnd(i) * 30, p = span(u, 0.3, 0.7); if (p < 1) scr.line(80 + Math.cos(a) * l * p, 60 + Math.sin(a) * l * p, 80 + Math.cos(a) * (l * p + 6), 60 + Math.sin(a) * (l * p + 6), W, 1); } if (u < 0.4) glow(scr, 0, 0, SW - 1, SH - 1, () => -4); }
    slam(scr, say(1, 'c2'), VOICE[1], 16, 80, 104, u, 0.3); shake(scr, u, 0.3, 0.5, 5);
  } },
  { d: 2.0, cut: 'cut', draw(scr, u) { // it opens: the super die, spinning faster and faster
    field(scr, 0, 0, SW - 1, SH - 1, () => 5); const open = easeOut(span(u, 0, 0.5)), gap = Math.round(open * 56);
    rays(scr, 80, 60, 16, u * (1 + u * 2), -2.2, 80 - gap, 0, 80 + gap, SH - 1); pool(scr, 80, 60, 20 + gap, 50, -2.2);
    casts(scr, gap, (side, x0) => (x, y) => 3.4 + (y - 27) / 60 - (side < 0 ? (x - x0) / 60 : (x0 + 70 - x) / 60) * 1.8);
    const spin = 1.2 * u + 7 * u ** 3, rise = easeOut(span(u, 0.2, 1.2)); // (the super die: a d20, sparkling)
    shoot(scr, [die('d20', 'sparkling', [0, -2 + rise * 2.2, 0], rotM(0.5 + spin * 0.4, spin, 0.3), 1.3 + rise * 0.5)], film({ at: [0, 0.5, 9], look: [0, 0, 0], fov: 1.0 }), u);
    for (let i = 0; i < 3; i++) { const r = ((u * 1.5 + i / 3) % 1) * 60; for (let a = 0; a < 40; a++) { const th = (a / 40) * Math.PI * 2; scr.set(Math.round(80 + Math.cos(th) * r), Math.round(56 + Math.sin(th) * r * 0.4), r < 30 ? W : H); } }
    if (u > 1.1) for (let i = 0; i < 20; i++) { const a = rnd(i) * Math.PI * 2, l = 30 + rnd(i * 3) * 40; scr.line(80 + Math.cos(a) * l, 56 + Math.sin(a) * l * 0.7, 80 + Math.cos(a) * (l + 8 + u * 6), 56 + Math.sin(a) * (l + 8 + u * 6) * 0.7, H, 1); }
    slam(scr, say(1, 'c4'), VOICE[1], 11, 80, 106, u, 0.9); if (u > 1.85) glow(scr, 0, 0, SW - 1, SH - 1, () => -(u - 1.85) * 30);
  } },
  { d: 2.8, cut: 'flash', draw(scr, u) { foundry(scr, u * 0.5, 0.8); glow(scr, 0, 0, SW - 1, SH - 1, () => 1.2); logo(scr, 'smith', 80, 44, 132, u, 0.1); const p = fontPixels(up(say(1, 'line')), 'display', 6, H); if (u > 0.7) stamp(scr, p, 80, 84, { centre: true, shadow: 1 }); } },
]);

// 2 · Chip Exchange
const STACKS = [[-7, -6, 30, 0], [-3.2, -2, 22, 1], [3, -4, 36, 2], [7.5, -9, 26, 3], [-9, -13, 34, 4], [1, -12, 40, 5], [10, -1, 18, 0], [-5, 3, 14, 2]];
spot(2, [
  { d: 2.0, draw(scr, u) { // through the towers, looking up
    bokeh(scr, u, 21, 4.8); const z = 14 - easeIo(u / 2) * 8, cam = camera([Math.sin(u) * 1.5, 1.2, z], [0, 5.5, z - 14], 1.15), st = stage(cam);
    ground(scr, cam, felt(0, -4, 14));
    for (const [x, zz, n, c] of STACKS) for (let i = 0; i < n; i++) chip(st, [x, 0.17 + i * 0.36, zz], rotM(0, (i * 0.7 + x) % 1, 0), c);
    const mask = st.draw(scr); shimmer(scr, mask, (u * 150) % 200 - 20, 4, 1); vignette(scr);
    slam(scr, say(2, 'c1'), 'marquee', 11, 80, 20, u, 0.8);
  } },
  { d: 1.8, cut: 'whip', draw(scr, u) { // close on a stack's edge, up to its top
    const y = 1 + easeIo(span(u, 0, 1.6)) * 7, cam = camera([4.2, y, 4.2], [0, y + 0.6, 0], 0.9), st = stage(cam);
    bokeh(scr, u, 3, 4.9); for (let i = 0; i < 24; i++) chip(st, [0, 0.17 + i * 0.36, 0], rotM(0, i * 0.4, 0), i % 6 === 5 ? 1 : 0); chip(st, [3, 0.17, -4], rotM(0, 0, 0), 2);
    const mask = st.draw(scr); shimmer(scr, mask, (u * 160) % 200 - 30, 6, 1); twinkles(scr, 5, 20, 10, 140, 100, u, 2);
  } },
  { d: 2.4, cut: 'flash', draw(scr, u) { // raining chips: each falls turning and lands flat on a stack, the stacks climbing
    const cam = camera([0, 10, 15], [0, 3.2, 0], 1.1), st = stage(cam), base = [[-5, 0, 6, 0], [0, -2, 9, 2], [5, 0, 5, 1]], rain = 34;
    sweep(scr, 80, 30, 1.8, 4.9); ground(scr, cam, felt(0, 0, 12));
    const h = base.map(([, , n]) => n), land = (j) => 0.15 + j * 0.06;
    for (let j = 0; j < rain; j++) if (u >= land(j)) h[j % 3]++;
    base.forEach(([x, z, , c], s) => { for (let i = 0; i < h[s]; i++) chip(st, [x, 0.17 + i * 0.36, z], rotM(0, i * 0.9, 0), (c + Math.floor(i / 3)) % 6); });
    for (let j = 0; j < rain; j++) { const left = land(j) - u; if (left < 0 || left > 1.2) continue; const s = j % 3, [x, z] = base[s], hh = base[s][2] + Math.floor(j / 3) + 0.17 + 0.36 * 0; const y = hh * 0.36 + 0.17 + 30 * left * left; chip(st, [x + (rnd(j) - 0.5) * left * 4, y, z + (rnd(j + 1) - 0.5) * left * 3], rotM(left * 9 * (j % 2 ? 1 : -1), left * 4, left * 7), (j * 5) % 6); }
    const mask = st.draw(scr); shimmer(scr, mask, (u * 140) % 220 - 30, 5, 1);
    for (let j = 0; j < rain; j++) { const since = u - land(j); if (since < 0 || since > 0.4) continue; const s = j % 3, p = pt(cam, [base[s][0], (base[s][2] + Math.floor(j / 3) + 1) * 0.36 + 0.5 + since * 3, base[s][1]]); if (p) words(scr, `+${D.CHIP_TIERS[1 + (j % 4)]?.price ?? 5}¢`.replace('¢', ''), VOICE[2], 6, p[0], p[1] - 4, { shadow: 1 }); }
    lowerThird(scr, say(2, 'c2'), u, 0.5, 2.4, 100);
  } },
  { d: 1.6, cut: 'zoom', draw(scr, u) { // one chip spinning down on its edge, wobbling, falling flat
    const cam = camera([0, 3.2, 7], [0, 1, 0], 0.95), st = stage(cam); bokeh(scr, u, 8, 4.7); ground(scr, cam, felt(0, 0, 6));
    const lean = Math.PI / 2 - easeIn(span(u, 0, 1.4)) * (Math.PI / 2 - 0.02), yaw = u * (14 - u * 6);
    const m = mulM(rotM(0, yaw, 0), rotM(0, 0, lean)); chip(st, [0, 0.2 + Math.sin(lean) * 1.55, 0], m, 0);
    const mask = st.draw(scr); shimmer(scr, mask, (u * 180) % 200 - 30, 4, 2); if (u > 1.4 && u < 1.6) shake(scr, u, 1.4, 0.2, 2);
  } },
  { d: 1.4, cut: 'slide', draw(scr, u) { // the tiers' board: each tier turning over to its price
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 4.6 - ((x + y) % 6 === 0 ? 0.6 : 0)); const tiers = D.CHIP_TIERS.slice(1);
    tiers.forEach((tr, i) => { const y = 12 + i * 19, flip = span(u, 0.1 + i * 0.12, 0.3 + i * 0.12); scr.rect(10, y, 140, 15, K); scr.rect(11, y + 1, 138, 13, S); scr.rect(11, y + 7, 138, 1, K);
      if (flip > 0.5) { words(scr, up(tr.name), 'board', 8, 60, y + 7, { c: W, shadow: false }); words(scr, `${tr.price}¢`, 'board', 8, 126, y + 7, { c: H, shadow: false }); } else scr.rect(12, y + 2 + Math.round(flip * 10), 136, 2, M);
      coin2(scr, 20, y + 7, 5, u * 6 + i); });
  } },
  { d: 2.8, cut: 'flash', draw(scr, u) { endCard(scr, 2, u, 2.8, 'rays'); } },
]);

// 3 · Trick Trader
const TRICK_NAMES = () => Object.values(D.TRICKS).map((x) => x.name).filter(Boolean);
// 3 · Trick Trader: one trick short of a perfect Book. Filmed from the game's own things: its foil packs, opened the way
// a pack is opened at the Trader (ui/foilpack.js openPack: a seam torn down from the top right, the top trick showing
// in the tear, ripped open, the rest of the pack crumpling up and dropping away as the hand of tricks fans out, the
// first in front and the rare one at the very back); its tricks as the game prints them (ui/trickcard.js, taken as
// pictures); the Book as the game lists it (ui/trickcard.js trickItem).
const packSpec = (q, n) => ({ pack: packLook(q, D.PACKS[q]), n });
const LIVE_TRICKS = () => D.TRICK_IDS.filter((id) => D.TRICKS[id] && !D.TRICKS[id].retired);
// a pack's tricks, as rollPack makes them: of its set's quality, the rare one last (a Foil)
const handOf = (q, salt) => { const ids = LIVE_TRICKS(), near = Math.min(...ids.map((id) => Math.abs(D.qualityOf(D.TRICKS[id]) - q))), pool = ids.filter((id) => Math.abs(D.qualityOf(D.TRICKS[id]) - q) === near);
  return Array.from({ length: D.TUNING.shops.packSize }, (_, k) => ({ id: pool[Math.floor(rnd(salt * 31 + k * 7) * pool.length)], wear: D.WEAR.mint, ...(k === D.TUNING.shops.packSize - 1 ? { foil: 1 } : {}) })); };
const CARD_W = 1.05; // (a trick beside its pack, as at the Trader: about two thirds its width)
// One pack opened at second u from `from`: torn down from the top right (0.55s), the top trick in the tear, ripped open
// (0.45s), then crumpled up and dropped away (0.8s) as the hand fans out. → [the card in the tear (filmed first, behind
// the pack), the pack, the hand]; `front`: which of the hand to bring forward (pointed at), and how far
function opening(q, n, u, from, hand, front = null) {
  const tear = span(u, from, from + 0.55), rip = span(u, from + 0.55, from + 1), away = span(u, from + 1.3, from + 2.1), fan = span(u, from + 1.6, from + 2.3), lean = [-8, 16 + Math.sin(u * 1.3) * 4, 0];
  const at = [0, -away * away * 4.2, 0], turn = [lean[0], lean[1], away * away * 24], card = { pack: packSpec(q, n) };
  const pack = { spec: card.pack, at, turn, renew: (M) => M.torn() > tear * 0.72 + rip + 0.05, act: (M) => { if (tear > 0) M.tear(11, 30 - tear * 38); if (rip > 0) M.rip(1 - (1 - rip) ** 2); if (away > 0) M.away(Math.min(1, away * 1.6)); } };
  const inside = tear > 0 && away < 0.4 ? [{ spec: { card: hand[0], n: n * 10 }, at: [at[0], at[1], -0.05], turn, scale: 0.78 }] : [];
  const cards = fan <= 0 ? [] : hand.map((tr, i) => { const k = easeOut(span(fan, ((hand.length - 1 - i) * 0.09) / 0.7, 1)), c = i - (hand.length - 1) / 2, f = front && front.i === i ? front.k : 0;
    return { spec: { card: tr, n: n * 10 + i }, at: [lerp(0, c * 0.62, k) * (1 - f), lerp(0, -Math.abs(c) * Math.abs(c) * 0.06, k) * (1 - f) + f * 0.25, -i * 0.03 + f * 0.9], turn: [0, 0, -c * 7 * k * (1 - f)], scale: (CARD_W / 1.1) * (1 + f * 0.35) }; });
  return { inside, pack: away < 1 ? [pack] : [], cards };
}
// film one pack's opening: the card in the tear first, then the pack over it (where it is torn, what is behind shows),
// then the hand
function filmOpening(scr, o, cam, u) { if (o.inside.length) shoot(scr, o.inside, cam, u); shoot(scr, [...o.pack, ...o.cards], cam, u); }
const OPEN_CAM = { at: [0, 0.1, 5.4], look: [0, -0.05, 0], fov: 36 };
// the Book, as the game lists it: its tricks one to a row, and (one short) an empty row at the end; → a filmed page
const BOOK = [3, 11, 19, 27, 35, 43, 51].map((k) => ({ id: LIVE_TRICKS()[k % LIVE_TRICKS().length], wear: D.WEAR.mint }));
const PERFECT = () => handOf(4, 9)[D.TUNING.shops.packSize - 1];
function bookPage(done) {
  return { spec: { page: done ? 'book-done' : 'book', w: 3.4, make: () => h('div', { class: 'box col', style: { width: '330px', gap: '6px', padding: '12px' } },
    h('b', { class: 'cap', text: `📖 ${t('select.book')}` }), ...BOOK.map((x) => trickItem(x)), done ? trickItem(PERFECT()) : h('div', { class: 'tag-t trick tk-item', style: { opacity: 0.35, borderStyle: 'dashed', minHeight: '24px' } })) } };
}
const desk = (scr) => { field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - 2 * Math.max(0, 1 - Math.hypot(x - 80, y - 60) / 90)); pool(scr, 80, 60, 70, 50, -1); };
spot(3, [
  { d: 2.0, draw(scr, u) { // your Book: every row filled but the last
    desk(scr); shoot(scr, [{ ...bookPage(false), at: [0, 0, 0], turn: [-24, 6, 0] }], { at: [0.2, -0.3, 6.2 - u * 0.6], look: [0, -0.1, 0], fov: 40 }, u);
    slam(scr, say(3, 'c1'), VOICE[3], 11, 80, 106, u, 0.8);
  } },
  { d: 2.8, cut: 'zoom', draw(scr, u) { // a pack opened: the tear, the trick in it, ripped open, the hand fanned out. Not it.
    sweep(scr, 80, 44, 2.4, 5); filmOpening(scr, opening(2, 0, u, 0.05, handOf(2, 1)), OPEN_CAM, u);
    slam(scr, say(3, 'c4'), VOICE[3], 13, 80, 106, u, 2.35);
  } },
  { d: 2.0, cut: 'flash', draw(scr, u) { // one more pack, and one more: opened faster, none of them it
    const i = Math.min(1, Math.floor(u / 1)), lu = (u - i) * 2.2; sweep(scr, 60 + i * 40, 44, 2.4, 5);
    filmOpening(scr, opening([1, 3][i], 1 + i, lu, 0, handOf([1, 3][i], 2 + i)), { ...OPEN_CAM, at: [(i ? -0.6 : 0.6), 0.1, 5.2] }, lu);
    if (u - i < 0.06) glow(scr, 0, 0, SW - 1, SH - 1, () => -3); slam(scr, say(3, 'c5'), VOICE[3], 11, 80, 106, u, 0.2);
  } },
  { d: 2.0, cut: 'flash', draw(scr, u) { // the Royal set: the rare one at the back, brought forward. That's the one.
    const lu = u * 1.6 + 0.4; field(scr, 0, 0, SW - 1, SH - 1, () => 5); rays(scr, 80, 46, 20, u * 0.9, -1.6 * span(u, 1.1, 1.5));
    filmOpening(scr, opening(4, 3, lu, 0, handOf(4, 9), { i: D.TUNING.shops.packSize - 1, k: easeIo(span(u, 1.2, 1.7)) }), OPEN_CAM, lu);
    if (u > 1.3) { pool(scr, 80, 50, 44, 40, -1.2); twinkles(scr, 14, 30, 6, 130, 100, u, 7); } slam(scr, say(3, 'c2'), VOICE[3], 12, 80, 106, u, 1.45);
  } },
  { d: 1.4, cut: 'whip', draw(scr, u) { // into the Book: the last row filled. Perfect.
    desk(scr); shoot(scr, [{ ...bookPage(true), at: [0, 0, 0], turn: [-24, 6, 0] }], { at: [0.2, -0.3, 5.4], look: [0, -0.1, 0], fov: 40 }, u);
    glow(scr, 0, 0, SW - 1, SH - 1, (x, y) => -1.2 * Math.max(0, 1 - Math.hypot(x - 80, y - 60) / 80) * span(u, 0.1, 0.5)); twinkles(scr, 14, 10, 10, 150, 100, u, 3);
    slam(scr, say(3, 'c6'), VOICE[3], 15, 80, 16, u, 0.3);
  } },
  { d: 1.8, cut: 'flash', draw(scr, u) { endCard(scr, 3, u, 1.8, 'stripes'); } },
]);

// 4 · Dice Shop
spot(4, [
  { d: 1.8, draw(scr, u) { // one die tumbling down the felt, the camera running with it
    const o = { xs: -10, zs: 0, xt: 6, zt: 0, h0: 5, t0: 0, nx: 3, nz: 2, yaw: 0.6, spin: 5, s: 1.1 }, [p, m] = thrown(u, o);
    const v = view([p[0] - 3, 3, 8], [p[0] + 1, 1, 0], 1.0), cam = camera(v.at, v.look, v.fov); ground(scr, cam, felt(p[0], 0, 7), () => 4.8);
    { const s = pt(cam, [p[0], 0, p[2]]); if (s) scr.toneEllipse(Math.round(s[0]), Math.round(s[1]), 12, 3, 1); }
    shoot(scr, [die('d20', 'glass', p, m, 1.05)], film(v), u); vignette(scr);
  } },
  { d: 2.6, cut: 'whip', draw(scr, u) { // the pour: dozens at once
    const v = view([0, 13, 13], [0, 0, -1.5], 1.05), dice = pourOf(40, 7); ground(scr, camera(v.at, v.look, v.fov), felt(0, 0, 14));
    shoot(scr, dice.map((o, i) => { const [p, m] = thrown(u, o); return die(o.type, o.mat, p, m, 0.6, i); }), film(v), u); slam(scr, say(4, 'c1'), VOICE[4], 12, 80, 16, u, 0.5); shake(scr, u, 0.15, 0.8, 2);
  } },
  { d: 1.6, cut: 'cut', draw(scr, u) { // from above: every shape the House rolls
    const h = 19 - easeOut(span(u, 0, 1.6)) * 5, v = view([0, h, 0.01], [0, 0, -1], 1.0), dice = pourOf(40, 7);
    ground(scr, camera(v.at, v.look, v.fov), felt(0, 0, 16)); shoot(scr, dice.map((o, i) => { const [p, m] = thrown(9, o); return die(o.type, o.mat, p, m, 0.6, i); }), film(v), u); slam(scr, say(4, 'c2'), VOICE[4], 16, 80, 60, u, 0.35);
  } },
  { d: 1.6, cut: 'slide', draw(scr, u) { // the shelves: every shape, in every material, turning as the light passes
    field(scr, 0, 0, SW - 1, SH - 1, (x) => 4.5 + ((x - 6) % 37 < 2 ? 0.6 : 0)); const v = view([0, 0, 14], [0, 0, 0], 1.0), cam = camera(v.at, v.look, v.fov), rows = [2.1, -2.9];
    const shown = (r, i) => [TYPES[(r * 4 + i) % TYPES.length], MATS[r * 4 + i]];
    shoot(scr, [0, 1].flatMap((r) => [0, 1, 2, 3].map((i) => { const [type, mat] = shown(r, i); return die(type, mat, [-6.3 + i * 4.2, rows[r], 0], rotM(0.45, u * 1.4 + r * 4 + i, 0.15), 0.85, r * 4 + i); })), film(v), u);
    rows.forEach((ry, r) => { const y = Math.round(pt(cam, [0, ry - 1.25, 0])[1]); shelf(scr, 4, y, 152); for (let i = 0; i < 4; i++) { const [type, mat] = shown(r, i); words(scr, up(type), 'display', 6, Math.round(pt(cam, [-6.3 + i * 4.2, 0, 0])[0]), y + 6, { c: H, shadow: false }); } });
    glow(scr, 0, 0, SW - 1, SH - 1, (x) => (Math.abs(x - u * 110) < 18 ? -1 : 0)); lowerThird(scr, say(4, 'c4'), u, 0.4, 1.6, 104);
  } },
  { d: 1.4, cut: 'zoom', draw(scr, u) { // two at the camera: boxcars
    const v = view([0, 3, 9], [0, 0.8, 0], 1.0); ground(scr, camera(v.at, v.look, v.fov), felt(0, 0, 8), () => 4.9);
    shoot(scr, [[-1.4, 0], [1.4, 1]].map(([x, i]) => { const [p, m] = thrown(u, { xs: x * 2, zs: -12, xt: x, zt: 2, h0: 3, t0: i * 0.08, nx: 2, nz: 1, yaw: 0.3 - i * 0.6, spin: 3 }); return die('d6', 'plastic', p, m, 1, i); }), film(v), u); slam(scr, say(4, 'c3'), VOICE[4], 14, 80, 22, u, 0.85); shake(scr, u, 0.85, 0.3, 3);
  } },
  { d: 3.0, cut: 'flash', draw(scr, u) { endCard(scr, 4, u, 3, 'rays'); } },
]);

// The coats and the wallets as the game makes them (ui/gear3d.js, the Gift Shop's own: their cloth, their stitching,
// their hardware), filmed; a coat's cloth swinging with how the shot moves it (sway: its body, its sleeves, its tie,
// each [x, y, z] radians), a wallet opened so far (pose)
const JIDS = () => Object.keys(D.JACKETS), WIDS = () => Object.keys(D.WALLETS);
const coat = (id, at, turn, sway, scale = 1) => ({ spec: jacketSpec(id), at, turn, sway, scale });
const purse = (id, at, turn, pose = 0, scale = 0.26) => ({ spec: walletSpec(id, 2500), at, turn, pose, scale });
// a coat's cloth as it steps (a walk: the body rocking, the sleeves swinging after it, the tie after them)
const stepSway = (ph, k = 1) => [[0.14 * k * Math.sin(ph), 0, 0.1 * k * Math.cos(ph)], [0.42 * k * Math.sin(ph + 1), 0, 0.16 * k * Math.cos(ph + 0.6)], [0.3 * k * Math.sin(ph + 1.8), 0, 0.1 * k * Math.cos(ph + 1.2)]];
// a coat's cloth caught by a push (k how hard, fading as it settles after `t` seconds)
const pushSway = (t, k = 1) => { const e = Math.exp(-t * 2.6) * k, w = Math.sin(t * 9); return [[0.3 * e * w, 0, 0.12 * e * w], [0.6 * e * Math.sin(t * 9 - 0.8), 0, 0.2 * e * w], [0.5 * e * Math.sin(t * 9 - 1.5), 0, 0]]; };
const rod = () => (prop('rod') ? [{ root: prop('rod'), at: [0, 0.86, 0] }] : []);
// a piece's name over its shot in the spot's voice, a line about it along the bottom
const named = (scr, name, voice, line, u, d) => { words(scr, name, voice, 12, 80, 16, { c: W, shadow: 2 }); lowerThird(scr, up(line), u, 0.22, d, 100); };
const royal = (scr, u) => { field(scr, 0, 0, SW - 1, SH - 1, () => 5); rays(scr, 80, 50, 18, u * 0.6, -1.4); }; // (the dark and the rays a royal piece is shown in)
const studio = (scr, u, cx = 80, cy = 50) => { sweep(scr, cx, cy, 2.6, 4.9); vignette(scr, 1.2); };

// 5 · Coat Check: every coat in the House, out for a turn: a conga line, close as it passes, the endless rail, the pile
spot(5, [
  { d: 2.6, draw(scr, u) { // the conga line: every coat, one after another, stepping round in a wave
    studio(scr, u, 80, 60); const ids = JIDS();
    shoot(scr, ids.map((id, i) => { const s = u * 1.5 + (ids.length - 1 - i) * 1.2 - 6.5, ph = s * Math.PI * 1.2 + i; return coat(id, [s, Math.abs(Math.sin(ph)) * 0.14, 1.6 * Math.cos(s * 0.42) - 1.4], [0, 30 - 40 * Math.sin(s * 0.42), 6 * Math.sin(ph)], stepSway(ph)); }), { at: [0.3, 0.7, 5.4 - u * 0.4], look: [0, 0.05, -0.8], fov: 40 }, u);
    slam(scr, say(5, 'c1'), VOICE[5], 10, 80, 104, u, 0.9);
  } },
  { d: 1.6, cut: 'whip', draw(scr, u) { // close as they pass: the cloth, the stitching, the buttons
    studio(scr, u, 80, 40); const ids = JIDS();
    shoot(scr, ids.map((id, i) => { const x = (i - 3) * 1.75 - u * 4.2, ph = x * 2 + i; return Math.abs(x) < 3.2 ? coat(id, [x, Math.abs(Math.sin(ph)) * 0.08, 0], [0, 22, 0], stepSway(ph, 1.4)) : null; }).filter(Boolean), { at: [0, 0.35, 2.5], look: [0, 0.2, 0], fov: 34 }, u);
  } },
  { d: 2.2, cut: 'slide', draw(scr, u) { // the rail: an endless closet of them, the camera running along it, each swinging as it is passed
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 4.9 - Math.max(0, 1 - Math.abs(y - 40) / 50) * 1.2); const ids = JIDS(), cx = u * 2.6, gap = 1.25;
    const cast = [...rod().map((r) => ({ ...r, at: [cx, 0.86, 0] }))];
    for (let k = Math.floor((cx - 4) / gap); k < Math.floor((cx - 4) / gap) + ids.length; k++) { const x = k * gap, since = (cx - x + 1.5) / 2.6; cast.push(coat(ids[((k % ids.length) + ids.length) % ids.length], [x, 0, 0], [0, 42, 0], since > 0 ? pushSway(since, 0.9) : null)); }
    shoot(scr, cast, { at: [cx - 1.2, 0.35, 3.4], look: [cx + 1.6, 0.2, 0], fov: 38 }, u);
    glow(scr, 0, 0, SW - 1, SH - 1, (x) => (x > 110 ? (x - 110) / 22 : 0)); // (the rail running off into the dark)
  } },
  { d: 1.8, cut: 'flash', draw(scr, u) { // dropped into a pile: one after another, tumbling down, the cloth flying
    studio(scr, u, 80, 70); const ids = JIDS();
    shoot(scr, ids.map((id, i) => { const t0 = i * 0.11, f = u - t0; if (f < 0) return null; const land = 0.42, k = Math.min(1, f / land), y = lerp(3.4, 0.1 + i * 0.07, k * k), r = rnd(i * 5);
      return coat(id, [(r - 0.5) * 1.6, y, (rnd(i * 7) - 0.5) * 0.9], [-80 * k * k + (1 - k) * 40 * Math.sin(f * 7), r * 360, (1 - k) * 90 * Math.sin(f * 5 + i)], f < land ? [[0.6 * Math.sin(f * 22), 0, 0.3], [0.9 * Math.sin(f * 25 + 1), 0, 0.4], [0.7, 0, 0]] : pushSway(f - land, 0.7)); }).filter(Boolean), { at: [0, 2.6, 5.2], look: [0, 0.4, 0], fov: 38 }, u);
    slam(scr, say(5, 'c3'), VOICE[5], 11, 80, 16, u, 1.1);
  } },
  { d: 1.0, cut: 'cut', draw(scr, u) { // the pile, the camera easing in
    studio(scr, u, 80, 70); shoot(scr, JIDS().map((id, i) => coat(id, [(rnd(i * 5) - 0.5) * 1.6, 0.1 + i * 0.07, (rnd(i * 7) - 0.5) * 0.9], [-80, rnd(i * 5) * 360, 0])), { at: [0, 2.2 - u * 0.3, 4.6 - u * 0.4], look: [0, 0.4, 0], fov: 38 }, u);
    slam(scr, say(5, 'c4'), VOICE[5], 10, 80, 104, u, 0.1);
  } },
  { d: 2.8, cut: 'flash', draw(scr, u) { endCard(scr, 5, u, 2.8, 'stage'); } },
]);

// 6 · Gift Shop: the jackets, every cut its own shot
// one of each: the blazer, the long coat, the bomber, the parka, the tuxedo, and the Regal last
const CUTS = [['standard', 'turn'], ['long', 'tilt'], ['leather', 'spin'], ['rain', 'gust'], ['tuxedo', 'spot'], ['regal', 'crown']];
function cutShot(id, how) {
  return { d: 1.45, cut: how === 'turn' ? 'fade' : how === 'spin' ? 'whip' : how === 'spot' ? 'iris' : 'flash', draw(scr, u) {
    const J = D.JACKETS[id] || {}, name = J.name || id; let at = [0, 0, 0], turn = [0, 20, 0], sway = null, cam = { at: [0, 0.2, 3.2], look: [0, 0, 0], fov: 34 };
    if (how === 'turn') { studio(scr, u); turn = [0, -30 + u * 60, 0]; sway = [[0, 0.05, 0], [0, 0.2 * Math.sin(u * 3), 0], [0, 0.15, 0]]; cam.at = [0, 0.3, 3.4 - u * 0.5]; }
    if (how === 'tilt') { studio(scr, u, 80, 70); cam = { at: [0.4, -0.9 + u * 1.2, 2.4], look: [0, -0.5 + u * 0.8, 0], fov: 34 }; sway = stepSway(u * 4, 0.6); }
    if (how === 'spin') { studio(scr, u); turn = [0, easeOut(span(u, 0, 1.1)) * 360 + 20, 0]; const w = (1 - span(u, 0, 1.1)) * 1.2; sway = [[0, 0.3 * w, 0.2 * w], [0.2 * w, 0.6 * w, 0.9 * w], [0, 0.5 * w, 0.4 * w]]; }
    if (how === 'gust') { field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 3.6 + y / 80); for (let i = 0; i < 40; i++) { const x = (rnd(i) * 200 + u * 140) % 200 - 20, y = (rnd(i * 3) * 130 + u * 40) % 130; scr.set(Math.round(x), Math.round(y), W); }
      const g = 0.5 + 0.5 * Math.sin(u * 6); sway = [[0.1 * g, 0, -0.35 * g], [0.3 * g, 0, -0.7 * g], [0, 0, -0.6 * g]]; turn = [0, 10, 0]; }
    if (how === 'spot') { field(scr, 0, 0, SW - 1, SH - 1, () => 5); pool(scr, 80, 50, 46, 60, -2.2 * easeOut(span(u, 0, 0.4))); turn = [0, 15 - u * 10, 0]; sway = [[0, 0, 0], [0, 0, 0], [0.3 * Math.sin(u * 5), 0, 0.2 * Math.cos(u * 5)]]; }
    if (how === 'crown') { royal(scr, u); turn = [0, u * 50 - 20, 0]; sway = pushSway(u, 0.5); cam.at = [0, 0.5, 3.6]; }
    shoot(scr, [coat(id, at, turn, sway, 1)], cam, u);
    if (how === 'crown') twinkles(scr, 12, 30, 10, 130, 100, u, 5);
    named(scr, name, VOICE[6], J.effect || '', u, 1.45);
  } };
}
spot(6, [...CUTS.map(([id, how]) => cutShot(id, how)), { d: 3.3, cut: 'flash', draw(scr, u) { endCard(scr, 6, u, 3.3, 'stripes'); } }]);

// 7 · Dodgy Corner
function rain(scr, u, n = 50) { for (let i = 0; i < n; i++) { const x = (rnd(i) * 200 + u * 60) % 200 - 20, y = (rnd(i * 3) * 140 + u * 220) % 140 - 10; scr.line(x, y, x - 2, y + 5, i % 3 ? M : H, 1); } }
function alley(scr, u) { field(scr, 0, 0, SW - 1, SH - 1, (x, y) => (y < 70 ? 4.7 - ((x % 22) < 1 || (y % 9) < 1 ? -0.3 : 0) : 3.9 + (y - 70) / 60 - ((x + Math.floor(u * 2)) % 30 < 2 ? 0.6 : 0))); pool(scr, 120, 20, 30, 50, -1.6); scr.rect(118, 0, 3, 60, K); scr.rect(112, 4, 15, 4, H); }
spot(7, [
  { d: 2.2, draw(scr, u) { alley(scr, u); rain(scr, u); glow(scr, 0, 0, SW - 1, SH - 1, (x, y) => (Math.floor((y + x * 0.3) / 5) % 2 ? 0.8 : 0)); slam(scr, say(7, 'c1'), 'club', 12, 60, 34, u, 0.8); letterbox(scr, 12); } },
  { d: 2.2, cut: 'fade', draw(scr, u) { // a torch finds things on the ground
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - ((x * 3 + y * 7) % 23 === 0 ? 0.7 : 0)); const bx = 20 + Math.sin(u * 1.6) * 60 + u * 30, by = 72 + Math.cos(u * 2) * 10;
    const things = [[42, 70, 'card'], [86, 84, 'ticket'], [118, 66, 'bone'], [70, 94, 'chip']];
    for (const [x, y, k] of things) { if (Math.hypot(x - bx, y - by) > 34) continue; if (k === 'card') card(scr, x, y, 0.6, '', 0.2); else if (k === 'ticket') { scr.rect(x - 9, y - 5, 18, 10, K); scr.rect(x - 8, y - 4, 16, 8, H); scr.rect(x - 8, y - 1, 16, 1, M); } else if (k === 'bone') { shoot(scr, [die('d6', 'bone', [(x - 80) / 13, 0.5, (y - 70) / 13], rotM(0.4, 0.8, 0.2), 0.6)], film({ at: [0, 3, 6], look: [0, 0, 0], fov: 1 }), u); } else coin2(scr, x, y, 4, 0.3); }
    glow(scr, 0, 0, SW - 1, SH - 1, (x, y) => { const d = Math.hypot((x - bx) / 36, (y - by) / 24); return d < 1 ? -2.2 * (1 - d * d) : 0.6; }); rain(scr, u, 20);
  } },
  { d: 1.6, cut: 'iris', draw(scr, u) { // through the glass: a closer look
    field(scr, 0, 0, SW - 1, SH - 1, () => 4.6); card(scr, 70, 64, 1.2, TRICK_NAMES()[9], 0.15);
    const lx = 70 + Math.sin(u * 2) * 10, ly = 56; glow(scr, lx - 26, ly - 26, lx + 26, ly + 26, (x, y) => (Math.hypot(x - lx, y - ly) < 24 ? -1 : 0)); inset(scr, (sub) => { field(sub, 0, 0, SW - 1, SH - 1, () => 3); card(sub, 80, 60, 3.4, TRICK_NAMES()[9], 0.1); }, Math.round(lx - 16), ly - 12, 32);
    for (let a = 0; a < 80; a++) { const th = (a / 80) * Math.PI * 2; scr.set(Math.round(lx + Math.cos(th) * 25), Math.round(ly + Math.sin(th) * 25), a % 10 < 5 ? W : H); scr.set(Math.round(lx + Math.cos(th) * 26), Math.round(ly + Math.sin(th) * 26), K); }
    scr.line(lx + 18, ly + 18, lx + 34, ly + 34, S, 4); scr.line(lx + 18, ly + 18, lx + 34, ly + 34, M, 2);
  } },
  { d: 1.6, cut: 'glitch', draw(scr, u) { // snapped: each find a photo in the flash
    const i = Math.min(2, Math.floor(u / 0.53)), into = u - i * 0.53; field(scr, 0, 0, SW - 1, SH - 1, () => 4.8);
    scr.rect(30, 16, 100, 80, W); field(scr, 34, 20, 125, 82, (x, y) => 3.8 - Math.max(0, 1 - Math.hypot(x - 80, y - 50) / 50) * 1.5);
    if (i === 0) card(scr, 80, 52, 1.2, TRICK_NAMES()[4], 0.2); else if (i === 1) { scr.rect(60, 42, 40, 20, H); scr.rect(60, 51, 40, 1, M); words(scr, t('select.book').toUpperCase(), 'board', 5, 80, 52, { c: K, shadow: false, outline: false }); } else coin2(scr, 80, 52, 14, 0.4);
    if (into < 0.08) glow(scr, 0, 0, SW - 1, SH - 1, () => -4);
    slam(scr, say(7, 'c2'), 'club', 10, 80, 106, u, 1.0);
  } },
  { d: 1.4, cut: 'cut', draw(scr, u) { alley(scr, u); rain(scr, u); words(scr, up(say(7, 'c3')), 'board', 8, 80, 50, { c: H }); vignette(scr, 2.4); } },
  { d: 3.0, cut: 'fade', draw(scr, u) { endCard(scr, 7, u, 3, 'stripes'); rain(scr, u, 25); } },
]);

// 8 · Royal Paradise (the hotel): the getaway, on FastCar's own country round its circuits (ui/channels/fastcar.js
// landscape: their ground, sky, hour, trees, the city and its tram, without the road) — the coast from the air, the
// waves, Neon's streets with the tram running through them, the pines by the lake, the desert at sundown, the bay
// going from sunset into night
let FCM = null, fcAsked = false;
const wantCountry = () => { if (!fcAsked) { fcAsked = true; import('./fastcar.js').then((m) => { FCM = m; }).catch(() => {}); } return FCM; };
function country(scr, id, view, sec, day = 0) {
  const m = wantCountry(); if (m) { try { return m.landscape(scr, id, view, sec, day); } catch { /* not this track */ } }
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => (y < 60 ? 3.6 - y / 40 : 2.6 + (y - 60) / 40)); return null; // (till the country is ready: a sky and the sea)
}
// a place named along the bottom: the circuit's own name
const placeCard = (scr, id, u, at, until) => lowerThird(scr, t(`tv.fc.track.${id}`).toUpperCase(), u, at, until, 98);
spot(8, [
  { d: 1.8, draw(scr, u) { // the coast from the air, the camera running along it: the sand, the surf, the reef, the deep
    const p = 18 + u * 5; country(scr, 'paradise', { at: [p, 3.5, 24], look: [p + 0.2, 3.5, 0], fov: 1.0 }, 4 + u);
    slam(scr, say(8, 'c1'), 'script', 11, 80, 18, u, 0.5); placeCard(scr, 'paradise', u, 0.9, 1.8);
  } },
  { d: 1.6, cut: 'whip', draw(scr, u) { // down on the beach: the waves rolling in, the sun coming up over the sea
    const p = 40 + u * 0.8; country(scr, 'paradise', { at: [p, 2.2, 0.4], toward: (FCM?.landmarks('paradise').sunA ?? 0) + 0.35, lift: 0.3, fov: 1.05 }, 10 + u); letterbox(scr, 10);
  } },
  { d: 1.9, cut: 'flash', draw(scr, u) { // Neon's streets in depth, the tram running through them, the camera running with it
    const sec = 22 + u, L = FCM?.landmarks('neon'), tp = L?.tramP ? L.tramP(sec) : 0, out = L?.tramOut ?? 6.5;
    country(scr, 'neon', { at: [tp - 6.5 + u * 0.4, out - 2.2, 0.75], look: [tp - 1.2, out + 0.6, 0.55], fov: 1.1 }, sec);
    placeCard(scr, 'neon', u, 0.4, 1.9);
  } },
  { d: 1.5, cut: 'fade', draw(scr, u) { // the pines by the lake, looking across the water
    const L = FCM?.landmarks('lakeside'), lk = L?.lake;
    if (lk) { const a = 0.6 + u * 0.12, r = lk[2]; country(scr, 'lakeside', { world: true, at: [lk[0] + Math.cos(a) * (r + 1.2), 0.75, lk[1] + Math.sin(a) * (r + 1.2)], look: [lk[0] - Math.cos(a + 0.3) * r, 0.9, lk[1] - Math.sin(a + 0.3) * r], fov: 1.1 }, 6 + u); }
    else country(scr, 'lakeside', { at: [10 + u, -4, 1.4], look: [20, -9, 0.5], fov: 1.1 }, 6 + u);
    placeCard(scr, 'lakeside', u, 0.3, 1.5);
  } },
  { d: 1.6, cut: 'whip', draw(scr, u) { // the desert at sundown: out in the sand, the mesas against the low sun
    country(scr, 'canyon', { at: [12 + u * 0.6, 12, 0.9], toward: (FCM?.landmarks('canyon').sunA ?? 0) + 0.25 - u * 0.1, lift: 1.4, fov: 1.05 }, 8 + u, 0.97); letterbox(scr, 10); placeCard(scr, 'canyon', u, 0.3, 1.6);
  } },
  { d: 1.6, cut: 'fade', draw(scr, u) { // the bay: the sun going down into the sea, and the night coming on over the city
    country(scr, 'sunset', { at: [10 + u * 0.5, 2.2, 0.7], toward: (FCM?.landmarks('sunset').sunA ?? 0) + 0.9 - u * 0.35, lift: 0.7, fov: 1.15 }, 14 + u, Math.min(1, 0.05 + u * 0.62));
    placeCard(scr, 'sunset', u, 0.2, 1.2); slam(scr, say(8, 'c4'), VOICE[8], 14, 80, 30, u, 1.05); shake(scr, u, 1.05, 0.2, 2);
  } },
  { d: 2.0, cut: 'flash', draw(scr, u) { endCard(scr, 8, u, 2, 'rays'); } },
]);

// 9 · Penthouse Suite
function skyline(scr, u, lift = 0) {
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - (y / SH) * 1.6); for (let i = 0; i < 30; i++) if (rnd(i + Math.floor(u * 3)) < 0.8) scr.set(Math.round(rnd(i * 3) * SW), Math.round(rnd(i * 7) * 50), i % 4 ? H : W);
  scr.disc(128, 22 - lift, 8, W); scr.disc(124, 20 - lift, 7, toneAt(4.5));
  for (let i = 0; i < 14; i++) { const w = 8 + rnd(i) * 10, h = 20 + rnd(i * 5) * 40, x = i * 12 - 4; scr.rect(Math.round(x), Math.round(SH - h + lift), Math.round(w), Math.round(h), K); for (let y = SH - h + 4; y < SH; y += 4) for (let xx = x + 2; xx < x + w - 1; xx += 3) if (rnd(xx * 13 + y * 7 + Math.floor(u * 1.5)) < 0.35) scr.set(Math.round(xx), Math.round(y + lift), M); }
}
spot(9, [
  { d: 1.8, draw(scr, u) { // the lift going up
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 4.2 + ((x % 8) === 0 ? 0.5 : 0)); scr.rect(40, 14, 80, 40, K); scr.rect(42, 16, 76, 36, S);
    const floors = ['1', '2', '3', '4', say(9, 'c4')], at = Math.min(4, Math.floor(easeIn(span(u, 0, 1.5)) * 5)); floors.forEach((f, i) => { const x = 48 + i * 15; scr.disc(x + 4, 34, 6, i === at ? W : M); words(scr, f, 'board', 6, x + 4, 34, { c: i === at ? K : S, shadow: false, outline: false }); });
    const ay = 22 - Math.round((u * 8) % 4); polyFill(scr, [[76, ay + 4], [80, ay], [84, ay + 4]], H); slam(scr, say(9, 'c1'), 'deco', 10, 80, 82, u, 0.5);
  } },
  { d: 1.8, cut: 'cut', draw(scr, u) { skyline(scr, u); const k = easeIo(span(u, 0.1, 1.1)), dw = Math.round(80 * (1 - k)); scr.rect(0, 0, dw, SH, S); scr.rect(SW - dw, 0, dw, SH, S); scr.rect(dw - 1, 0, 1, SH, H); scr.rect(SW - dw, 0, 1, SH, H); lowerThird(scr, say(9, 'c2'), u, 0.9, 1.8, 96); } },
  { d: 1.8, cut: 'whip', draw(scr, u) { // a toast at the window: two of the House's best, meeting
    skyline(scr, u, 20); glow(scr, 0, 0, SW - 1, SH - 1, () => 1); const meet = easeIo(span(u, 0.1, 0.65));
    shoot(scr, [{ spec: drinkSpec('royal', { pick: 'none', skewer: [] }), at: [-1.5 + meet * 0.72, 0.15 + meet * 0.25, 0], turn: [0, 0, -12 * meet] }, { spec: drinkSpec('special', { pick: 'none', skewer: [], toy: 'none' }), at: [1.5 - meet * 0.72, 0.15 + meet * 0.25, 0], turn: [0, 40, 12 * meet] }], { at: [0, 0.6, 5.2], look: [0, 0.2, 0], fov: 32 }, u);
    if (u > 0.62 && u < 0.85) twinkles(scr, 6, 70, 30, 90, 50, u, 2); } },
  { d: 1.8, cut: 'zoom', draw(scr, u) { field(scr, 0, 0, SW - 1, SH - 1, () => 5); rays(scr, 80, 60, 12, u * 0.4, -0.9); const cam = camera([0, 0, 9], [0, 0, 0], 1), st = stage(cam), m = rotM(0.2, u * 2.2, 0.15);
    box3(st, [0, 0, 0], 3.2, 2, 0.12, m, H); const mask = st.draw(scr); shimmer(scr, mask, (u * 160) % 220 - 30, 8, 2); words(scr, say(9, 'c4'), 'deco', 12, 80, 58, { c: K, shadow: false, outline: false }); slam(scr, say(9, 'c3'), 'formal', 10, 80, 100, u, 0.8); } },
  { d: 1.8, cut: 'flash', draw(scr, u) { skyline(scr, u); for (let f = 0; f < 4; f++) { const at = f * 0.35, p = u - at; if (p < 0 || p > 0.9) continue; const cx = 30 + f * 34, cy = 30 + (f % 2) * 14; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = easeOut(span(p, 0, 0.5)) * 22; scr.set(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r + p * p * 10), p < 0.5 ? W : H); } } } },
  { d: 2.8, cut: 'flash', draw(scr, u) { skyline(scr, u, 10); glow(scr, 0, 0, SW - 1, SH - 1, () => 1.5); logo(scr, 'penthouse', 80, 44, 136, u, 0.1); if (u > 0.7) words(scr, up(say(9, 'line')), 'display', 6, 80, 86, { c: H }); } },
]);

// 10 · Sports Book
// gold falling over the picture, piling into columns along the bottom; u the seconds it has rained
function goldRain(scr, u, n = 40, cols = 7) {
  const mask = new Uint8Array(SW * SH), h = new Array(cols).fill(0), land = (j) => 0.1 + j * (1.8 / n);
  for (let j = 0; j < n; j++) if (u >= land(j) + 0.5) h[j % cols]++;
  for (let c = 0; c < cols; c++) for (let i = 0; i < h[c]; i++) { const x = 12 + c * (136 / (cols - 1)), y = 112 - i * 3; scr.rect(Math.round(x - 8), y - 1, 17, 4, K); scr.rect(Math.round(x - 7), y, 15, 2, i % 2 ? H : W); scr.rect(Math.round(x - 7), y + 2, 15, 1, E); for (let q = 0; q < 15; q++) mask[(y) * SW + Math.round(x - 7) + q] = 1; }
  for (let j = 0; j < n; j++) { const p = (u - land(j)) / 0.5; if (p < 0 || p >= 1) continue; const c = j % cols, x = 12 + c * (136 / (cols - 1)) + (rnd(j) - 0.5) * 10 * (1 - p), y = -10 + p * p * (112 - h[c] * 3 + 10); coin2(scr, Math.round(x), Math.round(y), 4 + (j % 3), u * 7 + j, mask); }
  shimmer(scr, mask, (u * 130) % 220 - 30, 6, 2); twinkles(scr, 8, 6, 60, 154, 112, u, 17);
}
spot(10, [
  { d: 1.6, draw(scr, u) { // a coin turning over, slowly, in the light
    field(scr, 0, 0, SW - 1, SH - 1, () => 5); pool(scr, 80, 56, 60, 44, -1.6); const cam = camera([0, 0, 6], [0, 0, 0], 1), st = stage(cam);
    coin3(st, [0, Math.sin(u * 2) * 0.2, 0], rotM(Math.PI / 2 - 0.6 + u * 2.2, 0.35, 0.1), 1.5); const mask = st.draw(scr); shimmer(scr, mask, (u * 170) % 220 - 40, 8, 2); twinkles(scr, 10, 30, 10, 130, 100, u, 4);
  } },
  { d: 2.4, cut: 'flash', draw(scr, u) { sport(scr, 'globall', u); glow(scr, 0, 0, SW - 1, SH - 1, () => 1.2); goldRain(scr, u); slam(scr, say(10, 'c1'), 'varsity', 10, 80, 20, u, 0.6); } },
  { d: 1.8, cut: 'whip', draw(scr, u) { // cut to the beat: three sports, a word on each
    const i = Math.min(2, Math.floor(u / 0.6)), into = u - i * 0.6; sport(scr, ['kickball', 'dribblehoops', 'packing'][i], into); glow(scr, 0, 0, SW - 1, SH - 1, () => 1);
    const mask = new Uint8Array(SW * SH); for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2, r = easeOut(span(into, 0, 0.4)) * 60; coin2(scr, Math.round(80 + Math.cos(a) * r), Math.round(60 + Math.sin(a) * r * 0.8), 4, u * 9 + j, mask); } shimmer(scr, mask, (u * 200) % 220, 5);
    slam(scr, say(10, ['c2', 'c3', 'c4'][i]), VOICE[10], 18, 80, 56, into, 0.05); if (into < 0.06) glow(scr, 0, 0, SW - 1, SH - 1, () => -3);
  } },
  { d: 2.0, cut: 'cut', draw(scr, u) { // towers of coins, gold still dropping on them
    const cam = camera([Math.sin(u * 0.6) * 3, 1 + u * 2.4, 13], [0, 4 + u, 0], 1.1), st = stage(cam); sweep(scr, 80, 20, 1.6, 4.9); ground(scr, cam, felt(0, 0, 12));
    const towers = [[-5, -2, 18], [-1, -5, 26], [3, -1, 14], [6.5, -6, 30], [-8, -8, 22], [1.5, 3, 9]];
    for (const [x, z, n] of towers) { for (let i = 0; i < n; i++) coin3(st, [x, 0.12 + i * 0.25, z], rotM(0, i * 0.5, 0)); const p = (u * 1.7 + x * 0.1) % 1; coin3(st, [x, n * 0.25 + 8 * (1 - p) * (1 - p), z], rotM(p * 8, 0, p * 5)); }
    const mask = st.draw(scr); shimmer(scr, mask, (u * 140) % 220 - 30, 7, 2); twinkles(scr, 10, 10, 10, 150, 90, u, 8);
  } },
  { d: 1.4, cut: 'slide', draw(scr, u) { // the board: today's sports and their prices
    field(scr, 0, 0, SW - 1, SH - 1, () => 4.8); words(scr, say(10, 'c5'), 'varsity', 7, 80, 10, { c: H, shadow: 1 }); const sp = D.SPORTS, odds = D.ODDS;
    for (let i = 0; i < 6; i++) { const y = 20 + i * 16, flip = span(u, 0.1 + i * 0.08, 0.3 + i * 0.08); scr.rect(6, y, 148, 13, K); scr.rect(7, y + 1, 146, 11, S); scr.rect(7, y + 6, 146, 1, K);
      if (flip > 0.5) { words(scr, up(sp[i % sp.length].name), 'board', 7, 8, y + 2, { left: true, c: W, shadow: false, outline: false }); words(scr, odds[(i * 9 + 13) % odds.length][1], 'board', 7, 134, y + 6, { c: H, shadow: false, outline: false }); } else scr.rect(8, y + 2 + Math.round(flip * 8), 144, 2, M); }
  } },
  { d: 2.8, cut: 'flash', draw(scr, u) { endCard(scr, 10, u, 2.8, 'rays'); goldRain(scr, u * 0.6, 14, 5); } },
]);

// 11 · Paradise Casino: the whole House, cut to a beat
const REEL = [[4, 1], [2, 2], [0, 1], [3, 2], [10, 1], [1, 4]]; // [spot, shot] borrowed for each beat
spot(11, [
  { d: 1.4, draw(scr, u) { field(scr, 0, 0, SW - 1, SH - 1, () => 5); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, on = (i + Math.floor(u * 14)) % 4 === 0; scr.disc(Math.round(80 + Math.cos(a) * 66), Math.round(60 + Math.sin(a) * 48), on ? 2 : 1, on ? W : M); } if (u > 0.5 && Math.floor(u * 10) % 3) logo(scr, 'casino', 80, 58, 110, u, 0.5, { still: true }); } },
  ...REEL.map(([n, s], i) => ({ d: 1.0, cut: i % 2 ? 'glitch' : 'flash', draw(scr, u) { const sh = SPOTS[n][s]; sh.draw(scr, 0.6 + u * 0.9, 0.5); slam(scr, say(11, `c${i + 1}`), VOICE[11], 16, 80, 60, u, 0.05); } })),
  { d: 3.6, cut: 'flash', draw(scr, u) { endCard(scr, 11, u, 3.6, 'rays'); } },
]);

// 12 · Gift Shop: the wallets, every kind its own shot: the wall of them; a billfold opened like a book; duct tape over
// the seam; a money clip turning; a chained snap swinging on its chain; a zip, its pull swinging; the Royal Luxury
const KINDS = [['worn_leather', 'book'], ['duct_tape', 'pop'], ['diamond_clip', 'turn'], ['chained_snap', 'swing'], ['neon_zip', 'zip'], ['royal_luxury', 'crown']];
function kindShot(id, how) {
  return { d: 1.35, cut: how === 'swing' ? 'whip' : how === 'crown' ? 'iris' : 'flash', draw(scr, u) {
    const W8 = D.WALLETS[id] || {}; let at = [0, 0, 0], turn = [-12, 18, 0], pose = 0, cam = { at: [0, 0.2, 3.4], look: [0, 0, 0], fov: 34 };
    if (how === 'book') { studio(scr, u); pose = easeIo(span(u, 0.2, 1.0)); turn = [-18, 14 - pose * 14, 0]; }
    if (how === 'pop') { studio(scr, u, 60, 50); pose = backOut(span(u, 0.5, 0.75)) * 0.9; turn = [-10, -20 + u * 20, (1 - span(u, 0.4, 0.6)) * 6 * Math.sin(u * 40)]; }
    if (how === 'turn') { field(scr, 0, 0, SW - 1, SH - 1, () => 5); rays(scr, 80, 56, 14, u, -1); turn = [-24, 105 + u * 120, 0]; }
    if (how === 'swing') { studio(scr, u, 80, 30); const a = Math.sin(u * 4) * 0.5; at = [Math.sin(a) * 0.5, 0.3 - Math.cos(a) * 0.1, 0]; turn = [-6, 10, a * 40]; }
    if (how === 'zip') { studio(scr, u, 100, 50); pose = 0; turn = [-14, 30 - u * 30, Math.sin(u * 6) * 8]; at = [0, Math.sin(u * 6) * 0.08, 0]; }
    if (how === 'crown') { royal(scr, u); pose = easeOut(span(u, 0.3, 1.2)); turn = [-16, 20 - u * 10, 0]; }
    if (pose > 0.05) cam.at = [0, 0.2, 3.4 + pose * 1.6]; shoot(scr, [purse(id, at, turn, pose)], cam, u); if (how === 'turn' || how === 'crown') twinkles(scr, 12, 30, 10, 130, 100, u, 6);
    named(scr, W8.name || id, VOICE[12], t(`tv.ad.12.k.${how}`), u, 1.35);
  } };
}
spot(12, [
  { d: 1.5, draw(scr, u) { // the wall: every wallet in its place, lit one after another
    field(scr, 0, 0, SW - 1, SH - 1, () => 4.7); const ids = WIDS().slice(0, 12);
    shoot(scr, ids.map((id, i) => purse(id, [((i % 4) - 1.5) * 1.7, (1 - Math.floor(i / 4)) * 1.25, 0], [-14, 18 + Math.sin(u * 2 + i) * 10, 0], 0, 0.24)), { at: [0, 0, 6.2], look: [0, 0, 0], fov: 40 }, u);
    for (let i = 0; i < 12; i++) if (u < 0.05 + i * 0.06) glow(scr, (i % 4) * 40, Math.floor(i / 4) * 37, (i % 4) * 40 + 39, Math.floor(i / 4) * 37 + 36, () => 2); // (each cubby dark till its light comes on)
    slam(scr, say(12, 'c1'), VOICE[12], 10, 80, 108, u, 0.9);
  } },
  ...KINDS.map(([id, how]) => kindShot(id, how)),
  { d: 2.4, cut: 'flash', draw(scr, u) { endCard(scr, 12, u, 2.4, 'stripes'); } },
]);

// ---------- the break ----------
// the card: Paradise Sports, we'll be right back (BR-2: the station's bumper, its logo and the line)
function breakCard(scr, s, sec) { STN.bumper(scr, s * (STN.BUMPER_SECS / AD_CARD), sec, up(t('tv.ad.break'))); }
// ---------- the station's own spots (BR-3) ----------
// Paradise Sports promoting itself, one of a break's three spots about one break in two: the Sports Book (every
// match, every race, bet it at the Book), or what is on (the seven sports' names slammed in turn, live)
const SPORTS7 = ['globall', 'kickball', 'dribblehoops', 'gridiron', 'packing', 'fastcar', 'beast'];
function promo(scr, kind, u, sec) {
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - Math.max(0, 1 - Math.abs(y - 58) / 40) * 1.4); rays(scr, 80, 58, 14, u * 0.25, -0.7, 0, 0, SW - 1, SH - 1);
  if (u < 2.6) { STN.logoCentred(scr, 44, 'big', { build: Math.min(1, u / 1.8), gleam: u > 1.9 ? (u - 1.9) / 0.7 : null }); return; }
  if (u > AD_EACH - 2.6) { STN.logoCentred(scr, 30, 'mid', { gleam: (u - (AD_EACH - 2.6)) / 2.6 }); slam(scr, up(t(kind === 'book' ? 'tv.promo.book.3' : kind.startsWith('trailer:') ? `tuner.${kind.slice(8)}` : 'tv.promo.live')), 'marquee', 10, 80, 80, u, AD_EACH - 2.4); return; }
  if (kind.startsWith('trailer:')) { // a sport's own trailer: its best footage cut quick, letterboxed, its name slammed over it
    const sport = kind.slice(8), n = Math.floor((u - 2.6) / 1.6), into = u - 2.6 - n * 1.6;
    if (!FOOTAGE || !FOOTAGE(sport, scr, into, n)) scr.fill(K);
    scr.rect(0, 0, SW, 14, K); scr.rect(0, SH - 14, SW, 14, K);
    if (into < 0.12 && n > 0) scr.tone(0, 14, SW, SH - 28, -1);
    slam(scr, up(t(`tuner.${sport}`)), 'marquee', 12, 80, 60, u, 5.2, { until: 7.4, shake: true });
    if (u > 7.6) words(scr, up(t('tv.promo.trailer')), 'display', 7, 80, SH - 8, { c: H });
    return;
  }
  if (kind === 'book') {
    slam(scr, up(t('tv.promo.book.1')), 'marquee', 12, 80, 40, u, 2.7, { until: 6.4, shake: true });
    words(scr, up(t('tv.promo.book.2')), 'display', 7, 80, 62, { c: H });
    const n = Math.floor((u - 6.5) / 0.6); if (u > 6.5) slam(scr, up(t(`tuner.${SPORTS7[((n % 7) + 7) % 7]}`)), 'marquee', 11, 80, 40, u - n * 0.6, 6.5, { c: W });
  } else {
    slam(scr, up(t('tv.promo.next')), 'display', 8, 80, 26, u, 2.7);
    STN.emblem(scr, 80, 86, 8, { sec });
    const n = Math.floor((u - 3.2) / 0.85); if (u > 3.2) slam(scr, up(t(`tuner.${SPORTS7[((n % 7) + 7) % 7]}`)), 'marquee', 13, 80, 52, u - n * 0.85, 3.2, { shake: true });
  }
}
const SHOW = new Map(); // (each spot's shots, with the last stretched so they add up to AD_EACH)
function shotsOf(n) {
  if (SHOW.has(n)) return SHOW.get(n); const list = SPOTS[n % SPOTS.length] || SPOTS[11], sum = list.reduce((a, x) => a + x.d, 0);
  const out = list.map((x, i) => (i === list.length - 1 ? { ...x, d: Math.max(0.5, x.d + AD_EACH - sum) } : x)); SHOW.set(n, out); return out;
}
export const spotLength = (n) => shotsOf(n).reduce((a, x) => a + x.d, 0);
// one spot at second u of it (the TV lab and the checks draw one on its own)
export function drawSpot(scr, n, u) { run(scr, shotsOf(n), Math.max(0, Math.min(AD_EACH - 0.001, u))); }
// (the footage a sport's trailer is cut from: set by whoever has the sports' shows, ui/channels/index.js:
// (sport, scr, u, n) draws the n-th clip of that sport at u seconds in, → whether it could)
let FOOTAGE = null;
export const setPromoFootage = (fn) => { FOOTAGE = fn; };
export const TRAILERS = ['globall', 'kickball', 'dribblehoops', 'gridiron'];
export const promoOf = (t0) => { const r = rnd(Math.round(t0 * 10) + 17); return r < 0.2 ? 'book' : r < 0.35 ? 'next' : r < 0.5 ? (FOOTAGE ? `trailer:${TRAILERS[Math.floor(rnd(Math.round(t0 * 10) + 41) * TRAILERS.length)]}` : 'next') : null; };
// The spots and the station's own two promos, each the same every time it airs: drawn once into frames
// (ui/channels/adreel.js, TV-16). (Live: the break's card, with the station's bumper, and the snow between spots, cheap
// and kept to the clock; a sport's trailer, cut from its league's games as this run has them; and any spot that does
// not draw the same picture twice.)
const REELS = () => [...SPOTS.map((_, n) => [`spot:${n}`, (scr, u) => drawSpot(scr, n, u), AD_EACH, sportsIn]),
  ...['book', 'next'].map((kind) => [`promo:${kind}`, (scr, u) => promo(scr, kind, u, u), AD_EACH])];
export const reelList = REELS;
// (the reels begin when the Book's floor opens, ui/bookui.js warmBook, so most are in before the first break)
// (fetched as the game loads, main.js; check: developer mode, each checked as it first airs)
let reeling = false;
export const wantReels = (check = false) => { if (reeling) return; reeling = true; loadReels('assets/tv/reels.bin', check).finally(() => drawReels(REELS())); };
export function commercial(scr, b, k, sec) {
  shotNote(scr, 'ad');
  const s = k * b.dur; wantReels(); wantSports();
  if (s < AD_CARD) return breakCard(scr, s, sec);
  const i = Math.min(b.ads.length - 1, Math.floor((s - AD_CARD) / AD_EACH)), u = s - AD_CARD - i * AD_EACH;
  // (BR-3 about one break in two, its middle spot is the station's own)
  const own = i === 1 && b.ads.length >= 3 ? promoOf(b.t) : null;
  const id = own ? `promo:${own}` : `spot:${b.ads[i] % SPOTS.length}`;
  if (own?.startsWith('trailer:')) promo(scr, own, u, sec); else { airReel(scr, id, u, (s, t) => (own ? promo(s, own, t, t) : drawSpot(s, b.ads[i], t))); wantReel(id); }
  if (u < 0.12 && i > 0) glow(scr, 0, 0, SW - 1, SH - 1, (x, y) => (rnd(y * 3 + Math.floor(sec * 30)) < 0.5 ? -3 : 2)); // (the cut between spots: a burst of snow)
}
