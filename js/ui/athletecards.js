// Athlete cards on screen (docs/ATHLETE-CARDS.md): a card's front (the athlete posed, drawn in the TV's six tones) and
// back (the season's line and the career), turned over with a click; an Athlete Pack opened; the binder in the Library.
import { h } from './core.js';
import { screen, W, E, S, K, H, M, HEAD, HB, HF, FF } from './pix.js';
import { F as PF } from './channels/packing.js';
import { F as GF } from './channels/globall.js';
import { GP } from './channels/gridiron.js';
import { athlete, BUILDS } from './athlete.js';
import { head3 } from './heads3d.js';
import { bodyOf, rigOf, move as hmove, ballIn } from './hooper.js';
import { steed, draw as drawSteed } from './steed.js';
import { camera } from './pix3d.js';
import { HOOPS } from '../content/hoopteams.js';
import * as R from '../run.js';
import * as AC from '../athletes.js';
import { t } from '../text.js';

const CW = 64, CH = 88, Z = 3;
// The front: the athlete in action in their side's kit, full length on their own ground (the pitch, the diamond, the
// court, the field, the mat, the pit lane, the track), drawn by the sport's own figure (ui/athlete.js, the hooper's
// moves, the steed) in the TV's six tones; the sport across the top, the name and side along the foot.
const KITS = { light: { skin: H, sleeve: W, suit: W, thigh: K, legs: W, shoes: K }, dark: { skin: H, sleeve: K, suit: K, thigh: W, legs: K, shoes: K } };
const GROUND = { packing: [S, M], globall: [M, E], kickball: [M, E], dribblehoops: [E, M], gridiron: [M, E], fastcar: [K, S], beast: [S, M] };
const FOOT = 70; // (where the feet are)
function scene(scr, sport) {
  const [sky, turf] = GROUND[sport] || [S, M];
  scr.fill(sky); for (let y = 0; y < FOOT - 18; y += 2) if (y % 6 === 0) scr.rect(0, y, CW, 1, darkOf(sky)); // (the stands, in rows)
  if (sport !== 'fastcar') for (let x = (FOOT % 5); x < CW; x += 5) scr.rect(x, FOOT - 22, 3, 2, darkOf(sky)); // (heads in the front row)
  scr.rect(0, FOOT - 6, CW, CH - FOOT + 6, turf); for (let y = FOOT - 4; y < CH; y += 3) scr.rect(0, y, CW, 1, darkOf(turf));
  if (sport === 'packing') { scr.rect(0, FOOT - 6, CW, 2, H); } // (the mat's edge)
  if (sport === 'fastcar') for (let x = 0; x < CW; x += 8) scr.rect(x, FOOT - 6, 4, 2, W); // (the kerb)
}
const findIn = (L, card) => L.find((T) => T.name === card.team)?.squad.find((p) => p.name === card.name);
// AC-12 no two cards strike the same pose: the card's own number seeds how far into the move it is caught (blended
// toward the next frame of the same move), each joint a touch off the book, the turn and tilt of the camera, the zoom
const seedOf = (s) => { let x = 2166136261; for (const c of String(s)) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return () => ((x = Math.imul(x ^ (x >>> 15), 2246822507) ^ Math.imul(x ^ (x >>> 13), 3266489909)) >>> 0) / 4294967296; };
function vary(A, B, rnd, far = 0.4) { const u = rnd() * far; return A.map((q, i) => [q[0] + ((B?.[i]?.[0] ?? q[0]) - q[0]) * u + (rnd() - 0.5) * (i ? 1.1 : 0.6), q[1] + ((B?.[i]?.[1] ?? q[1]) - q[1]) * u + (rnd() - 0.5) * (i ? 1.1 : 0.6)]); }
const pick = (rnd, list) => list[Math.floor(rnd() * list.length) % list.length];
// where the ball is on a card, by the move: at the boot at the moment of the strike (on the ground, the boot on it),
// on the brow for a header, in the gloves for a save, in the hands up for a catch, tucked for a carry
function ballAt(scr, j, at, foot = false, oval = false) {
  const p = at === 'foot' ? [j[FF][0] + 2, j[FF][1] - 2] : at === 'head' ? [j[HEAD][0] + 2, j[HEAD][1] - 5] : at === 'hands' ? [Math.round((j[HF][0] + j[HB][0]) / 2), Math.round((j[HF][1] + j[HB][1]) / 2) - 2] : at === 'tuck' ? [j[HF][0] + 1, j[HF][1] - 1] : null;
  if (!p) return; void foot;
  if (oval) { scr.ellipse(p[0], p[1], 4, 3, K); scr.ellipse(p[0], p[1], 3, 2, S); scr.rect(p[0] - 1, p[1] - 1, 3, 1, W); } else { scr.disc(p[0], p[1], 4, K); scr.disc(p[0], p[1], 3, W); scr.rect(p[0] - 1, p[1] - 1, 1, 1, H); }
}
// the moves a card can catch, by sport and position: [pose, the next frame of it, where the ball is]
const KICKS = [['contact', 'backswing', 'foot'], ['backswing', 'contact', 'foot']];
function figureOf(scr, card) {
  const dark = card.kit?.shirt === 'dark', look = KITS[dark ? 'dark' : 'light'], pat = card.kit?.pattern || 'plain', accent = dark ? M : E;
  const rnd = seedOf(card.id || card.name), head = { head3: head3(card.animal || 'fox', { turn: 0.2 + rnd() * 0.35, size: 1.05 }) }, sp = card.sport;
  const cam = { x: 28 + Math.round(rnd() * 6), y: FOOT, yaw: 0.35 + rnd() * 0.55, pitch: 0.05 + rnd() * 0.16 };
  if (sp === 'globall' || sp === 'kickball') { // the strike with the boot on the ball, a keeper full length, a header, a catch
    const book = sp === 'globall' ? { GK: [['dive', 'dive', 'hands']], DF: [['head', 'leap', 'head'], ...KICKS], MF: KICKS, FW: KICKS }[card.pos] || KICKS : [...KICKS, ['leap', 'head', 'hands']];
    const [a, b, at] = pick(rnd, book), P = vary(GF[a], GF[b], rnd);
    const j = athlete(scr, P, look, { ...cam, z: 2.15 + rnd() * 0.25, build: BUILDS[sp], pat, accent, ...head });
    if (j) ballAt(scr, j, at); return; }
  if (sp === 'gridiron') { // (AC-11 in the act: the receiver up for the ball, the back stretching for the line, the rusher driving, the kicker on it)
    const P_ = card.pos, book = ['WR', 'TE'].includes(P_) ? [[GF.leap, GF.head, 'hands'], [GF.run1, GF.run2, 'tuck']] : P_ === 'RB' ? [[GF.dive, GF.dive, 'tuck'], [GF.run1, GF.run2, 'tuck'], [GF.run2, GF.run1, 'tuck']]
      : ['DE', 'DT', 'OLB', 'MLB'].includes(P_) ? [[GP.drive, GP.stance3, null], [GF.run1, GP.drive, null]] : ['CB', 'FS', 'SS'].includes(P_) ? [[GF.leap, GF.head, 'hands'], [GF.run2, GF.run1, null]]
      : P_ === 'K' ? [[GF.contact, GF.backswing, 'foot']] : P_ === 'P' ? [[GP.punt, GF.through, 'foot']] : P_ === 'QB' ? [[GP.cock, GF.stand, 'qb']] : [[GP.stance3, GP.drive, null], [GP.drive, GP.stance3, null]];
    const [a, b, at] = pick(rnd, book), P = vary(a, b, rnd, 0.3);
    const j = athlete(scr, P, look, { ...cam, z: 2.1 + rnd() * 0.2, build: BUILDS.gridiron, pat, accent, ...head });
    if (!j) return; if (at === 'qb') { const hd = j[HB]; scr.ellipse(hd[0] - 1, hd[1] - 1, 4, 3, K); scr.ellipse(hd[0] - 1, hd[1] - 1, 3, 2, S); } else ballAt(scr, j, at, false, true); return; }
  if (sp === 'dribblehoops') { const p = findIn(HOOPS, card); if (!p) return;
    // AC-12c the shot at a real basket: the floor, then the goal ten feet up at the scale he is drawn at (pixels a foot:
    // zoom), the rim ahead of him, the board behind it side on, the stanchion down to the floor; the ball on its way to it
    const B = bodyOf(p), m = hmove(B, 'shot', { u: 0.08 + rnd() * 0.3, sec: rnd() }), sk = rigOf(B, m.pose), zoom = 4.6 + rnd() * 0.5, z = zoom * B.unit, y = FOOT - Math.round(m.up * zoom), yaw = 0.25 + rnd() * 0.5, x = 18 + Math.round(rnd() * 6);
    const rimY = Math.round(FOOT - 10 * zoom), rimX = Math.min(CW - 14, x + 20 + Math.round(rnd() * 6)), r = Math.round(0.75 * zoom), bx0 = rimX + r + 2;
    scr.rect(bx0 + 4, rimY - 2, 2, FOOT - rimY - 4, S); scr.rect(bx0 + 2, rimY - 4, 4, 2, S); // (the stanchion and its arm)
    scr.rect(bx0, rimY - Math.round(3.5 * zoom * 0.5), 2, Math.round(3.5 * zoom * 0.5) + 3, W); scr.rect(bx0, rimY - Math.round(3.5 * zoom * 0.5), 1, Math.round(3.5 * zoom * 0.5) + 3, H); // (the board, side on)
    const net = Math.round(1.5 * zoom); for (let k = 0; k <= net; k++) { const w2 = Math.round(r - (k * r * 0.4) / net); if (k % 2 === 0) { scr.set(rimX - w2, rimY + k, W); scr.set(rimX + w2, rimY + k, W); } if (k % 3 === 1) for (let u = -w2 + 1; u < w2; u += 2) scr.set(rimX + u, rimY + k, H); } // (the net)
    scr.rect(rimX - r, rimY, 2 * r + 1, 1, M); scr.rect(rimX + r, rimY, bx0 - rimX - r, 1, M); // (the rim, and its bracket to the board)
    athlete(scr, null, { skin: H, sleeve: H, suit: dark ? K : W, thigh: dark ? K : W, legs: W, shoes: dark ? W : K, bare: true }, { sk, build: B, x, y, z, yaw, pat, accent, ...head });
    if (m.ball) { const b = ballIn(sk, m.ball), bx = x + (b[0] * Math.cos(yaw) - b[2] * Math.sin(yaw)) * z, by = y + 1 - b[1] * z, br = Math.max(2, Math.round(0.4 * zoom)); scr.disc(Math.round(bx), Math.round(by), br + 1, K); scr.disc(Math.round(bx), Math.round(by), br, M); } return; }
  if (sp === 'packing') { const pk = pick(rnd, ['stance', 'lunge', 'up']); athlete(scr, vary(PF[pk] || PF.stance, PF[pick(rnd, ['stance', 'lunge', 'up'])], rnd), { skin: H, sleeve: H, suit: dark ? K : M, thigh: dark ? K : M, legs: H, shoes: K, bare: true }, { x: 30 + Math.round(rnd() * 4), y: FOOT, z: 2.2 + rnd() * 0.2, build: BUILDS.packing, plane: 'front', yaw: 1.0 + rnd() * 0.4, pitch: 0.05 + rnd() * 0.1, ...head }); return; }
  if (sp === 'fastcar') { // the driver in the suit, helmet under the arm, a fist up on the podium
    scr.rect(14, FOOT - 9, 36, 4, H); scr.rect(14, FOOT - 9, 36, 1, W);
    const fp = pick(rnd, ['fists', 'kneelSky', 'shush']), plane = fp === 'fists' ? 'front' : 'side';
    athlete(scr, vary(GF[fp] || GF.stand, GF.stand, rnd, 0.25), { skin: H, sleeve: M, suit: M, thigh: M, legs: M, shoes: K }, { x: 32, y: FOOT - 8, z: 2.2, build: BUILDS.globall, plane, yaw: plane === 'side' ? 0.35 + rnd() * 0.4 : undefined, pat: 'sash', accent: W, ...head });
    return; }
  if (sp === 'beast') { // the runner at full stretch, side on
    const model = steed(card.kind || 'horse', { phase: rnd(), gait: 'run', jockey: { silks: { body: card.silks || 'white', pattern: 'plain', accent: 'shade' }, head: 0, pose: 'crouch' } }), c = camera([0.1 + rnd() * 0.5, 1.0 + rnd() * 0.4, -2.5], [0, 0.95, 0], 0.95, CW, CH);
    drawSteed(scr, c, model, [0, 0, 0], [1, 0, 0]); }
}
// the card's picture (its pixels: a screen of CW × CH) → the screen
export function cardPicture(card) {
  const scr = screen(CW, CH), dark = card.kit?.shirt === 'dark';
  scene(scr, card.sport); figureOf(scr, card);
  // the frame: a white border, the sport in a tab, the name and side in a bar along the foot, the rank in a corner
  scr.rect(0, 0, CW, 2, W); scr.rect(0, CH - 2, CW, 2, W); scr.rect(0, 0, 2, CH, W); scr.rect(CW - 2, 0, 2, CH, W);
  const sport = t(`ac.short.${card.sport}`).toUpperCase(); scr.rect(2, 2, sport.length * 4 + 3, 8, K); scr.text(sport, 4, 3, W);
  const rk = `${card.rank}`; scr.rect(CW - 4 - rk.length * 4, 2, rk.length * 4 + 2, 8, dark ? W : K); scr.text(rk, CW - 3 - rk.length * 4, 3, dark ? K : W);
  scr.rect(2, CH - 17, CW - 4, 15, K); scr.rect(2, CH - 17, CW - 4, 1, H);
  const nm = String(card.name).toUpperCase().slice(0, 15), sd = [String(card.animal || card.kind || '').toUpperCase(), card.num != null ? `#${card.num}` : ''].filter(Boolean).join(' ').slice(0, 15); // (AC-12b under the name: his kin, the animal his head is, and his number on the shirt: AC-12d)
  scr.text(nm, Math.max(4, Math.round(CW / 2 - nm.length * 2)), CH - 15, W); scr.text(sd, Math.max(4, Math.round(CW / 2 - sd.length * 2)), CH - 8, H);
  return scr;
}
function front(card) {
  const scr = cardPicture(card);
  const cv = h('canvas', { class: 'ac-front', width: CW, height: CH }), cx = cv.getContext('2d'), img = cx.createImageData(CW, CH); scr.toImage(img); cx.putImageData(img, 0, 0);
  cv.style.width = `${CW * Z}px`; cv.style.height = `${CH * Z}px`; return cv;
}
const darkOf = (c) => (c === W ? H : c === H ? E : c === E ? M : c === M ? S : K);
// a card: its front, turned over (a click) its back. owned: how many you have (0: an empty sleeve)
export function athleteCard(card, owned = 1) {
  if (!owned) return h('div', { class: 'ac-card ac-missing', title: t('ac.missing', { rank: card.rank }) }, h('b', { text: `#${card.rank}` }), h('small', { text: t(`ac.sport.${card.sport}`) }));
  // (AC-10 the back as a sports card's: the card's number, the name across a band in the side's colour, the position,
  // the number and the side, then the season's line in the sport's own columns, last season's row above it)
  const L = R.athleteLine(card), dark = card.kit?.shirt === 'dark';
  const table = L ? h('table', { class: 'ac-stats' }, h('tr', {}, h('th', { text: '' }), ...L.cols.map((c) => h('th', { text: c }))), ...L.rows.map((r) => h('tr', {}, ...r.map((x, i) => h(i ? 'td' : 'th', { text: x })))))
    : h('div', { class: 'ac-lines' }, ...R.athleteBack(card).map(([k, v]) => h('div', { class: 'row between ac-line' }, h('span', { text: k }), h('b', { text: v }))));
  const back = h('div', { class: 'ac-back' }, h('div', { class: 'ac-bk-no', text: `${card.rank}` }), h('div', { class: `ac-bk-band ${dark ? 'dark' : 'light'}` }, h('b', { text: String(card.name).toUpperCase() }), h('span', { text: [card.pos, card.num != null ? `#${card.num}` : null, card.team].filter(Boolean).join(' · ') })),
    h('div', { class: 'ac-bk-sub', text: `${t(`ac.sport.${card.sport}`)} · ${t('ac.rank', { rank: card.rank, season: card.id.split(':')[0] })}` }), table, h('div', { class: 'ac-bk-foot', text: t('ac.back.foot', { season: card.id.split(':')[0] }) }));
  const el = h('div', { class: 'ac-card clickable', title: t('ac.flip') }, front(card), back, owned > 1 ? h('i', { class: 'ac-count', text: `×${owned}` }) : null);
  el.onclick = () => el.classList.toggle('flipped');
  return el;
}
// the binder: the season's set, its seven collections, what you have of each
export function binder() {
  const set = R.athleteSet(), have = AC.collection().have;
  return [h('p', { class: 'sub ac-binder-sub', text: t('ac.binder.sub', { season: set.season }) }),
    ...set.collections.map((c) => { const p = AC.progress(set, c.sport);
      return h('div', { class: 'col ac-coll' }, h('div', { class: 'row between' }, h('h3', { text: t(`ac.sport.${c.sport}`) }), h('span', { class: p.done ? 'good' : 'dim', text: p.done ? t('ac.complete') : t('ac.progress', { got: p.got, of: p.of }) })),
        h('div', { class: 'row wrap ac-row' }, ...c.cards.map((x) => athleteCard(x, have[x.id] || 0)))); })];
}
