// The pregame's and the post-game's cards of numbers (docs/BOOKIE.md, PG-8 … PG-10, PO-6 … PO-9), in the studio's
// card family (the wall behind, a white head band): the box score (the score by period, each side's badge), the
// scoring summary (every score with its period and clock, the side's badge, the scorer's portrait and name, what it
// was and the score after it), DribbleHoops' quarter by quarter and its game flow, each side's players' lines; and
// before a game, the two sides' numbers a game with their league ranks, and the key matchups by position, the two
// players close up with their lines against the league's average there.
import { perGameOf } from '../../sport/preview.js';
import { statStr } from '../../sport/form.js';
import { ord } from './teamgame.js';
import { W, E, S, K, H, M, TV_W as SW, TV_H as SH, textWidth } from '../pix.js';
import { studioWall, centred } from './packing.js';
import { badge } from '../badge.js';
import { portrait } from '../portrait.js';
import { fitWords, sideName } from '../fitwords.js';
import { CLUBS } from '../../content/clubs.js';
import { TEAMS } from '../../content/teams.js';
import { HOOPS } from '../../content/hoopteams.js';
import { GRID } from '../../content/gridteams.js';
import * as FORM from '../../sport/form.js';
import { t } from '../../text.js';

const up = (s) => String(s ?? '').toUpperCase();
const LISTS = { globall: CLUBS, kickball: TEAMS, dribblehoops: HOOPS, gridiron: GRID };
// the two sides of a game, as the badge draws them (null for a bout: its packers have no side's badge)
export const sidesOf = (sport, who = {}) => { const L = LISTS[sport], ix = who.clubs || who.teams; return L && ix ? ix.map((i) => L[i % L.length]) : [null, null]; };
// an ordinal, in the text's words (1st, 2nd, 3rd, 12th)
export { ord } from './teamgame.js';
// what a score was, in words ('Goal', 'TD pass 19', 'RBI hit'); a bout's moves by their own name
export const whatOf = (s) => { const v = t(`tv.box.what.${s.what}`, { n: s.n ?? 0, runs: s.runs ?? 0, from: s.from || '' }); return v === `tv.box.what.${s.what}` ? up(String(s.what).replace(/([A-Z])/g, ' $1')) : v; };
// rows that between them fill the card from under its head band to its foot (docs/BOOKIE.md BX-3: never blank
// space): n rows from top → [the row's height, its y, the offset that centres a row drawn `base` tall in it]
const FOOT = SH - 3;
const spread = (n, top = 20, base = 18) => { const h = Math.max(base, Math.floor((FOOT - top) / Math.max(1, n))); return (i) => { const y = top + i * h; return { h: i === n - 1 ? FOOT - y : h, y, o: Math.floor((h - base) / 2) }; }; };
// a row's band at its place (the tone by turns) → the y to draw its contents at (off: below the centred top)
const band = (scr, at, i, off = 0) => { const { h, o, y } = at(i); scr.rect(6, y, 148, h - 1, i % 2 ? S : M); return y + o + off; };
const fmt = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('en-US') : v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1)) : String(v ?? '')); // (counts whole, thousands with a comma: 1,204)

// the card's frame: the wall, dimmed, and the head band with the title (and a badge each side, for two sides)
function frame(scr, sec, title, teams = null) {
  scr.fill(K); studioWall(scr, sec, { bare: true }); scr.tone(0, 0, SW, SH, 1);
  scr.rect(6, 4, 148, 12, W); centred(scr, up(title), 7, K);
  if (teams?.[0]) badge(scr, 8, 5, 10, teams[0]); if (teams?.[1]) { const w = badge(scr, 0, -40, 10, teams[1]); badge(scr, 152 - w, 5, 10, teams[1]); }
}
// a player's face, small, in a box (the portrait every graphic uses)
function face(scr, x, y, w, h, sport, team, idx, sec, side = 0) {
  const sq = team ? FORM.squadOf(sport, LISTS[sport]?.indexOf(team) ?? 0) : [], p = idx >= 0 ? sq[idx] : null;
  scr.rect(x - 1, y - 1, w + 2, h + 2, side ? S : M);
  if (p?.animal) portrait(scr, x, y, w, h, { sport, animal: p.animal, num: p.num, kit: team.kit }, sec, { plain: true, turn: side ? -1 : 1 }); else scr.rect(x, y, w, h, S);
}

// ---------- the box score ----------
// the score by period: a row each side (its badge and code), a column each period, the total (and Kickball's hits
// and errors, a shootout's kicks) in the lit columns at the end; the periods come up one at a time
export function lineCard(scr, k, sec, box, teams, names) {
  frame(scr, sec, t(`tv.box.title.${box.sport}`));
  const heads = box.heads, ex = box.extra?.heads || [], cols = heads.length + 1 + ex.length, cw = Math.max(9, Math.min(14, Math.floor((150 - 38) / cols))), x0 = SW - 6 - cw * cols, shown = heads.length + 1;
  const y0 = 31, rh = 34;
  heads.forEach((h, i) => { const s = up(h); scr.text(s, x0 + i * cw + Math.round((cw - textWidth(s)) / 2), y0 - 9, E); });
  ['T', ...ex].forEach((h, i) => { const x = x0 + (heads.length + i) * cw; scr.rect(x, y0 - 11, cw - 1, 8, i ? S : H); scr.text(h, x + Math.round((cw - 1 - textWidth(h)) / 2), y0 - 10, i ? W : K); });
  [0, 1].forEach((s) => { const y = y0 + s * rh + 7; scr.rect(6, y - 9, 148, rh - 1, s ? S : M);
    if (teams[s]) badge(scr, 9, y, 16, teams[s]); const code = up(teams[s]?.code || sideName(up(names?.[s] || ''), 6)); scr.text(code, teams[s] ? 9 + 18 : 9, y + 5, W);
    heads.forEach((_, i) => { if (i >= shown) return; const v = box.line[s][i], str = v == null ? '-' : String(v); scr.text(str, x0 + i * cw + Math.round((cw - textWidth(str)) / 2), y + 5, W); });
    if (shown > heads.length) { const tot = String(box.total[s]), x = x0 + heads.length * cw; scr.rect(x, y - 9, cw - 1, rh - 1, W); scr.text(tot, x + Math.round((cw - 1 - textWidth(tot)) / 2), y + 5, K);
      (box.extra?.vals?.[s] || []).forEach((v, i) => { const xx = x0 + (heads.length + 1 + i) * cw, str = String(v); scr.text(str, xx + Math.round((cw - 1 - textWidth(str)) / 2), y + 5, H); }); } });
  const w = box.total[0] === box.total[1] ? -1 : box.total[0] > box.total[1] ? 0 : 1;
  const fy = y0 + rh * 2; scr.rect(6, fy, 148, FOOT - fy, K); scr.rect(6, fy, 148, 1, H);
  centred(scr, up(w >= 0 ? t('tv.box.final', { team: names?.[w] ?? '' }) : t('tv.final')), fy + Math.floor((FOOT - fy - 5) / 2), W);
}

// the scoring summary, a page of it (from, n: which rows): each score's period and clock, the side's badge, the
// scorer's face and name, what it was, the score after it (the side that scored lit)
export const SCORE_ROWS = 5;
export function scoringCard(scr, k, sec, box, teams, names, from = 0, pages = 1) {
  frame(scr, sec, pages > 1 ? `${t('tv.box.scoring')} ${Math.floor(from / SCORE_ROWS) + 1}/${pages}` : t('tv.box.scoring'));
  // (the scores shared evenly over the pages, so the last page is never a row or two on an empty card)
  const per = Math.ceil(Math.min(box.scoring.length, SCORE_ROWS * pages) / pages), pg = Math.floor(from / SCORE_ROWS), rows = box.scoring.slice(pg * per, pg * per + per), at = spread(rows.length);
  if (!rows.length) { scr.rect(6, 20, 148, FOOT - 20, M); centred(scr, up(t('tv.box.none')), 66, H); return; }
  rows.forEach((s, i) => { const y = band(scr, at, i);
    scr.text(up(s.per), 9, y + 3, W); if (s.clock) scr.text(up(s.clock), 9, y + 10, H);
    const tm = teams[s.side]; let x = 33; if (tm) { badge(scr, x, y + 2, 14, tm); x += 16; }
    if (tm && s.idx >= 0) { face(scr, x + 1, y + 2, 13, 14, box.sport, tm, s.idx, sec, s.side); x += 17; }
    scr.text(fitWords(up(s.name), Math.floor((112 - x) / 4) + 2), x, y + 3, W); scr.text(fitWords(up(whatOf(s)) + (s.pat ? ` ${up(t('tv.box.pat'))}` : ''), Math.floor((126 - x) / 4)), x, y + 10, H);
    const a = String(s.score[0]), b = String(s.score[1]), sx = 152 - textWidth(`${a}-${b}`); scr.text(a, sx, y + 6, s.side === 0 ? W : H); scr.text('-', sx + textWidth(a) + 1, y + 6, H); scr.text(b, sx + textWidth(`${a}-`) + 1, y + 6, s.side === 1 ? W : H); });
}

// DribbleHoops' quarter by quarter: each quarter, each side's leading scorer that quarter (their face, name and
// points) and the score at its end
export function quartersCard(scr, k, sec, box, teams, names) {
  frame(scr, sec, t('tv.box.quarters'), teams);
  const qs = box.byQuarter.slice(0, 5), at = spread(qs.length);
  qs.forEach((q, i) => { const y = band(scr, at, i);
    const sc = `${q.score[0]}-${q.score[1]}`; scr.text(up(q.per), 9, y + 3, W); scr.text(sc, 9, y + 10, H);
    q.sides.forEach((p, s) => { if (!p) return; const x = s ? 92 : 38; face(scr, x, y + 2, 13, 14, 'dribblehoops', teams[s], p.idx, sec, s); scr.text(fitWords(up(p.name), 9), x + 16, y + 3, W); scr.text(`${p.pts} PTS`, x + 16, y + 10, H); }); });
}
// DribbleHoops' game flow: the margin through the game as a line (the home side's lead above the middle, the
// visitors' below, each side's badge on its half), the quarters marked, the largest lead each way
export function flowCard(scr, k, sec, box, teams, names) {
  frame(scr, sec, t('tv.box.flow'));
  const x0 = 26, x1 = 152, ym = 60, hh = 34, big = Math.max(6, ...box.flow.map((f) => Math.abs(f.d))), Y = (d) => Math.round(ym - (d / big) * hh);
  scr.rect(x0, ym - hh - 1, x1 - x0, hh * 2 + 3, S); scr.rect(x0, ym, x1 - x0, 1, E);
  for (let q = 1; q < box.heads.length; q++) { const x = Math.round(x0 + (q / box.heads.length) * (x1 - x0)); for (let y = ym - hh; y <= ym + hh; y += 2) scr.set(x, y, M); }
  box.heads.forEach((h, i) => scr.text(up(h), Math.round(x0 + ((i + 0.5) / box.heads.length) * (x1 - x0)) - 4, ym + hh + 4, E));
  if (teams[1]) badge(scr, 6, ym - hh, 16, teams[1]); if (teams[0]) badge(scr, 6, ym + hh - 16, 16, teams[0]);
  let px = x0, py = ym; const upto = k * 1.3;
  for (const f of box.flow) { if (f.at > upto) break; const x = Math.round(x0 + f.at * (x1 - x0)), y = Y(f.d); scr.line(px, py, x, py, f.d > 0 ? W : f.d < 0 ? H : E); scr.line(x, py, x, y, f.d > 0 ? W : f.d < 0 ? H : E); px = x; py = y; }
  const lead = (s) => Math.max(0, ...box.flow.map((f) => (s ? f.d : -f.d)));
  scr.text(up(t('tv.box.lead', { code: teams[1]?.code || '', n: lead(1) })), x0, 106, W); const l0 = up(t('tv.box.lead', { code: teams[0]?.code || '', n: lead(0) })); scr.text(l0, x1 - textWidth(l0), 112, H);
}
// a side's players' lines: its badge and name, a row each (the number, the name, the sport's columns), best first
export function playersCard(scr, k, sec, box, teams, names, side) {
  frame(scr, sec, t('tv.box.players', { team: sideName(up(names?.[side] || ''), 20) }));
  if (teams[side]) badge(scr, 8, 5, 10, teams[side]);
  const cols = box.cols, rows = (box.players[side] || []).slice(0, 6);
  // (each column as wide as its widest number or its label, three between: a shooting line 17-22 never runs into the next)
  const ws = cols.map(([c, l]) => Math.max(9, textWidth(l), ...rows.map((p) => textWidth(fmt(p.cells[c])))) + 4), cw = ws.reduce((a, b) => a + b, 0), nameW = box.sport === 'gridiron' ? 44 : 146 - cw, xs = ws.map((_, j) => 8 + nameW + ws.slice(0, j + 1).reduce((a, b) => a + b, 0));
  if (box.sport === 'gridiron') { // (Grid Iron's lines by what each did: passing, rushing, receiving, defence, kicking, each in a few words)
    const at = spread(rows.length, 20, 14); rows.forEach((p, i) => { const y = band(scr, at, i); scr.text(fitWords(up(p.name), 10), 9, y + 2, W);
      const parts = cols.filter(([c]) => p.cells[c]).map(([c, l]) => `${l} ${p.cells[c]}`); if (p.cells.td) parts.push(`${p.cells.td} TD`);
      scr.text(fitWords(parts.slice(0, 2).join('  '), 26), 9 + nameW - 1, y + 2, H); if (parts.length > 2) scr.text(fitWords(parts.slice(2).join('  '), 26), 9 + nameW - 1, y + 8, E); });
    return; }
  cols.forEach(([, l], i) => scr.text(l, xs[i] - textWidth(l), 20, E));
  const at = spread(rows.length, 26, 11); rows.forEach((p, i) => { const y = band(scr, at, i, 2);
    scr.text(fitWords(up(`${p.num != null ? `${p.num} ` : ''}${p.name}`), Math.floor(nameW / 4)), 9, y, W);
    cols.forEach(([c], j) => { const v = fmt(p.cells[c]); scr.text(v, xs[j] - textWidth(v), y, j === 0 ? W : H); }); });
}

// ---------- before the game ----------
// the two sides' numbers a game, side by side, each with its league rank (the better of the two lit)
export function teamStatsCard(scr, k, sec, pv, teams, names) {
  frame(scr, sec, t(pv.totals === 'season' ? 'tv.pv.statsTot' : pv.totals === 'last' ? 'tv.pv.statsLast' : 'tv.pv.stats'), teams);
  const st = pv.stats.slice(0, 7), at = spread(st.length, 18, 11); st.forEach((x, i) => { const y = band(scr, at, i, 2);
    const better = x.rank[0] === x.rank[1] ? -1 : x.rank[0] < x.rank[1] ? 0 : 1, l = fitWords(up(t(`tv.pv.stat.${pv.sport}.${x.key}`)), 13);
    centred(scr, l, y, H);
    // (the better of the two bright, the other a tone down; each rank after it, bright in the league's top three)
    [0, 1].forEach((s) => { const v = statStr(pv.sport, x.key, x.per[s]) ?? fmt(x.per[s]), r = up(ord(x.rank[s])), lit = better === s || better < 0 ? W : H, rc = x.rank[s] <= 3 ? W : E;
      if (s === 0) { scr.text(v, 9, y, lit); scr.text(r, 9 + textWidth(v) + 3, y, rc); }
      else { const rx = 151 - textWidth(r); scr.text(r, rx, y, rc); scr.text(v, rx - 3 - textWidth(v), y, lit); } }); });
}
// a key matchup: a position's best on each side close up, the line against the league's average there and their
// rank among the league's regulars at it
export function matchupCard(scr, k, sec, pv, mu, teams, names) {
  frame(scr, sec, t('tv.pv.matchup', { pos: t(`tv.pv.pos.${pv.sport}.${mu.pos}`) }));
  mu.sides.forEach((p, s) => { const x = s ? 82 : 6, tm = teams[s];
    scr.rect(x, 19, 72, 98, s ? S : M);
    const sq = tm ? FORM.squadOf(pv.sport, LISTS[pv.sport]?.indexOf(tm) ?? 0)[p.idx] : null;
    scr.rect(x + 2, 21, 68, 46, W); portrait(scr, x + 3, 22, 66, 44, { sport: pv.sport, animal: p.animal || sq?.animal || 'owl', num: p.num, kit: tm?.kit }, sec, { turn: s ? -1 : 1 });
    if (tm) badge(scr, x + 4, 23, 10, tm);
    scr.text(fitWords(up(`${p.num != null ? `#${p.num} ` : ''}${p.name}`), 17), x + 3, 69, W); scr.text(up(`${t(`tv.pv.pos.${pv.sport}.${mu.pos}`)} ${ord(p.rank)}`), x + 3, 76, p.rank <= 3 ? W : H); // (his rank at his position, right by it: no 'of so many')
    p.stats.slice(0, 3).forEach(([key, v, avg, rk], i) => { const y = 84 + i * 11; const lab = fitWords(up(t(`run.prop.stat.${pv.sport}.${key}`)), 10), val = statStr(pv.sport, key, v) ?? fmt(v), lg = statStr(pv.sport, key, avg) ?? fmt(avg), r = rk ? up(ord(rk)) : '';
      scr.text(lab, x + 3, y, H); scr.text(r, x + 69 - textWidth(r), y, rk && rk <= 3 ? W : E); scr.text(val, x + 69 - textWidth(r) - (r ? 3 : 0) - textWidth(val), y, W); scr.text(`${up(t('tv.mv.lg'))} ${lg}`, x + 3, y + 5, E); }); }); // (the number, then his rank in it)
}
// each side's superlatives as the desk says them: its numbers in the league's top three (or last)
export function superLines(pv, names) {
  // (for a number fewer of is better, conceded or thrown away, the fewest is the best: said that way round)
  return pv.supers.map((x) => t(x.dir < 0 ? (x.worst ? 'tv.pv.super.worstLow' : x.rank === 1 ? 'tv.pv.super.bestLow' : 'tv.pv.super.topLow') : x.worst ? 'tv.pv.super.worst' : x.rank === 1 ? 'tv.pv.super.best' : 'tv.pv.super.top', { team: names[x.side], stat: t(`tv.pv.stat.${pv.sport}.${x.key}`).toLowerCase(), rank: ord(x.rank), v: statStr(pv.sport, x.key, x.v) ?? fmt(x.v) }).replace(pv.totals && !perGameOf(pv.sport, x.key) ? t('tv.pv.aGame') : '\u0000', pv.totals === 'last' ? t('tv.pv.lastSeason') : t('tv.pv.thisSeason')));
}
void E; void H; void K;
