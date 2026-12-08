// Athlete cards on screen (docs/ATHLETE-CARDS.md): a card's front (the athlete posed, drawn in the TV's six tones) and
// back (the season's line and the career), turned over with a click; an Athlete Pack opened; the binder in the Library.
import { h } from './core.js';
import { screen, W, E, S, K, H, M } from './pix.js';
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
  if (sport === 'dribblehoops') { scr.rect(46, 14, 1, FOOT - 20, K); scr.rect(40, 14, 14, 9, W); scr.rect(40, 14, 14, 1, K); scr.rect(43, 23, 8, 1, M); } // (the stanchion and glass)
  if (sport === 'packing') { scr.rect(0, FOOT - 6, CW, 2, H); } // (the mat's edge)
  if (sport === 'fastcar') for (let x = 0; x < CW; x += 8) scr.rect(x, FOOT - 6, 4, 2, W); // (the kerb)
}
const findIn = (L, card) => L.find((T) => T.name === card.team)?.squad.find((p) => p.name === card.name);
function figureOf(scr, card) {
  const dark = card.kit?.shirt === 'dark', look = KITS[dark ? 'dark' : 'light'], pat = card.kit?.pattern || 'plain', accent = dark ? M : E;
  const head = { head3: head3(card.animal || 'fox', { turn: 0.35, size: 1.05 }) }, sp = card.sport;
  if (sp === 'globall' || sp === 'kickball') { // the strike, the ball off the boot (a keeper diving, a defender heading it, a kicker's own swing)
    const pk = sp === 'globall' ? { GK: 'dive', DF: 'head', MF: 'follow' }[card.pos] || 'strike' : card.rank % 3 === 0 ? 'follow' : card.rank % 3 === 1 ? 'strike' : 'leap';
    const j = athlete(scr, GF[pk] || GF.strike, look, { x: 30, y: FOOT, z: 2.3, build: BUILDS[sp], yaw: 0.55, pitch: 0.12, pat, accent, ...head });
    const f = j?.[11] || [40, FOOT - 6]; scr.disc(f[0] + 6, f[1] - 4, 4, K); scr.disc(f[0] + 6, f[1] - 4, 3, W); return; }
  if (sp === 'gridiron') { const qb = card.pos === 'QB', pose = (card.pos === 'WR' || card.pos === 'TE' ? GF.leap : card.pos === 'RB' ? GF.dive : ['DE', 'DT', 'OLB', 'MLB'].includes(card.pos) ? GP.drive : ['CB', 'FS', 'SS'].includes(card.pos) ? GF.leap : card.pos === 'K' ? GF.strike : null) || GP[qb ? 'cock' : { P: 'punt' }[card.pos] || 'stance3'] || /* (AC-11 in the act: the receiver up for the ball, the back stretching for the line, the rusher driving, the kicker through it) */ GP.stance2;
    const j = athlete(scr, pose, look, { x: 30, y: FOOT, z: 2.2, build: BUILDS.gridiron, yaw: 0.6, pitch: 0.12, pat, accent, ...head });
    const hnd = j?.[qb ? 8 : 9] || [24, 40]; scr.ellipse(hnd[0] + (qb ? -1 : 2), hnd[1] - 1, 4, 3, K); scr.ellipse(hnd[0] + (qb ? -1 : 2), hnd[1] - 1, 3, 2, S); return; }
  if (sp === 'dribblehoops') { const p = findIn(HOOPS, card); if (!p) return;
    const B = bodyOf(p), m = hmove(B, 'shot', { u: 0.2, sec: 0.2 }), sk = rigOf(B, m.pose), zoom = 7.5, z = zoom * B.unit, y = FOOT - Math.round(m.up * zoom), yaw = 0.45, x = 28;
    athlete(scr, null, { skin: H, sleeve: H, suit: dark ? K : W, thigh: dark ? K : W, legs: W, shoes: dark ? W : K, bare: true }, { sk, build: B, x, y, z, yaw, pat, accent, ...head });
    if (m.ball) { const b = ballIn(sk, m.ball), bx = x + (b[0] * Math.cos(yaw) - b[2] * Math.sin(yaw)) * z, by = y + 1 - b[1] * z; scr.disc(Math.round(bx), Math.round(by), 4, K); scr.disc(Math.round(bx), Math.round(by), 3, M); } return; }
  if (sp === 'packing') { athlete(scr, PF[['stance', 'lunge', 'up'][card.rank % 3]] || PF.stance, { skin: H, sleeve: H, suit: dark ? K : M, thigh: dark ? K : M, legs: H, shoes: K, bare: true }, { x: 32, y: FOOT, z: 2.3, build: BUILDS.packing, plane: 'front', yaw: 1.2, pitch: 0.1, ...head }); return; }
  if (sp === 'fastcar') { // the driver in the suit, helmet under the arm, a fist up on the podium
    scr.rect(14, FOOT - 9, 36, 4, H); scr.rect(14, FOOT - 9, 36, 1, W);
    const fp = ['fists', 'kneelSky', 'shush'][card.rank % 3], plane = fp === 'fists' ? 'front' : 'side';
    athlete(scr, GF[fp] || GF.stand, { skin: H, sleeve: M, suit: M, thigh: M, legs: M, shoes: K }, { x: 32, y: FOOT - 8, z: 2.2, build: BUILDS.globall, plane, yaw: plane === 'side' ? 0.5 : undefined, pat: 'sash', accent: W, ...head });
    return; }
  if (sp === 'beast') { // the runner at full stretch, side on
    const model = steed(card.kind || 'horse', { phase: 0.35, gait: 'run', jockey: { silks: { body: card.silks || 'white', pattern: 'plain', accent: 'shade' }, head: 0, pose: 'crouch' } }), c = camera([0.3, 1.2, -2.5], [0, 0.95, 0], 0.95, CW, CH);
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
  const nm = String(card.name).toUpperCase().slice(0, 15), sd = String(card.code || card.team || '').toUpperCase().slice(0, 15);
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
