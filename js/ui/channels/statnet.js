// TV-21 The Stat Network: a channel the Book's set goes to once a Grid Iron game is over, drawn as the set draws
// everything (the same picture, the same greens), with the game's numbers as a football site gives them: the score by
// quarter and the team numbers, then each side's passing, rushing, receiving, defence, kicking and punting, the
// scoring plays, and every drive with its plays. Paged and scrolled from the remote (nav: a page across, a line down).
import { W, E, S, K, H, M, TV_W as SW, TV_H as SH, textWidth } from '../pix.js';
import * as GI from '../../sport/gridiron.js';
import { GRID } from '../../content/gridteams.js';
import { logo, lockupSize } from '../station.js';

const LINE = 7, TOP = 24, ROWS = Math.floor((SH - TOP - 9) / LINE);
const pad = (s, n) => String(s).padStart(n), cut = (s, n) => String(s).toUpperCase().slice(0, n);
const clock = (q, secs) => { const left = Math.max(0, Math.round(GI.quarterSecs(q) - secs)); return `${q > 4 ? 'OT' : `Q${q}`} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
// the game's sheet: every page's lines ({ text, tone })
const sheetOf = (ev) => gridSheet(GI.script(ev.match.seed, ev.field, false, true), ev.field.map((x) => x.team ?? 0));
// (a Grid Iron game's sheet from its playing and its two teams' places in the league: SportNet's game pages read its
// play by play, quarter by quarter)
export function gridSheet(m, sides) {
  const teams = sides.map((i) => GRID[i ?? 0]), code = (k) => teams[k].code;
  const who = (k, i) => (i != null && i >= 0 ? (teams[k].squad[i] || teams[k].bench?.[i - teams[k].squad.length])?.name ?? '?' : '?');
  const P = m.players, S = m.stats, plays = m.ev.filter((e) => e.act === 'snap' && !e.try && e.res !== 'pen');
  // (each man's longest run and catch, from the plays)
  const long = { r: [{}, {}], c: [{}, {}] };
  for (const e of plays) { const k = e.off, y = e.yds || 0; if (e.kind === 'run' || e.kind === 'scramble') { const r = e.runner ?? e.car; long.r[k][r] = Math.max(long.r[k][r] ?? -99, y); } if (e.kind === 'pass' && e.caught) { const r = e.recBy ?? e.runner; long.c[k][r] = Math.max(long.c[k][r] ?? -99, y); } }
  // (the score at each quarter's end)
  const byQ = [[0, 0, 0, 0], [0, 0, 0, 0]]; let last = [0, 0];
  for (const e of m.ev) if (e.score) { const q = Math.min(4, e.q || 1) - 1; for (const k of [0, 1]) { byQ[k][q] += e.score[k] - last[k]; } last = e.score.slice(); }
  const hd = (t) => ({ text: t, tone: W, head: true }), ln = (t, tone = H) => ({ text: t, tone });
  const men = (k, f) => P[k].map((p, i) => ({ p, i })).filter(({ p }) => f(p) > 0).sort((a, b) => f(b.p) - f(a.p));
  const pages = [];
  pages.push({ title: 'SUMMARY', lines: [hd('      1   2   3   4    T'), ...[1, 0].map((k) => ln(`${code(k)} ${byQ[k].map((x) => pad(x, 3)).join(' ')}  ${pad(m.score[k], 3)}`, m.winner === k ? W : H)), ln(''),
    hd(`TEAM            ${pad(code(1), 5)} ${pad(code(0), 5)}`),
    ...[['FIRST DOWNS', 'first'], ['TOTAL YARDS', 'yds'], ['PASSING', 'pass'], ['RUSHING', 'rush'], ['TURNOVERS', 'to'], ['SACKED', 'sacks'], ['QB PRESSURES', 'prs'], ['QB HITS', 'qbh']].map(([l, k2]) => ln(`${l.padEnd(15)} ${pad(S[1][k2], 5)} ${pad(S[0][k2], 5)}`)),
    ln(`${'3RD DOWNS'.padEnd(15)} ${pad(`${S[1].third}-${S[1].thirdAtt}`, 5)} ${pad(`${S[0].third}-${S[0].thirdAtt}`, 5)}`), ln(`${'PENALTIES'.padEnd(15)} ${pad(`${S[1].pen}-${S[1].penYds}`, 5)} ${pad(`${S[0].pen}-${S[0].penYds}`, 5)}`),
    ln(`${'POSSESSION'.padEnd(15)} ${[1, 0].map((k) => pad(`${Math.floor(S[k].top / 60)}:${String(Math.round(S[k].top % 60)).padStart(2, '0')}`, 5)).join(' ')}`)] });
  const side = (title, head, rows) => pages.push({ title, lines: [1, 0].flatMap((k) => [hd(`${code(k)}  ${head}`), ...rows(k).map((t) => ln(t)), ln('')]) });
  side('PASSING', '       C/ATT  YDS TD INT', (k) => men(k, (p) => p.att).map(({ p, i }) => `${cut(who(k, i), 10).padEnd(10)} ${pad(`${p.cmp}/${p.att}`, 5)} ${pad(p.pyd, 4)} ${pad(p.ptd, 2)} ${pad(p.int, 3)}`));
  side('RUSHING', '      CAR  YDS  AVG TD LG', (k) => men(k, (p) => p.car).slice(0, 4).map(({ p, i }) => `${cut(who(k, i), 9).padEnd(9)} ${pad(p.car, 3)} ${pad(p.ryd, 4)} ${pad((p.ryd / p.car).toFixed(1), 4)} ${pad(p.rtd, 2)} ${pad(long.r[k][i] ?? 0, 2)}`));
  side('RECEIVING', '      REC  YDS TD LG TGT', (k) => men(k, (p) => p.tgt).slice(0, 5).map(({ p, i }) => `${cut(who(k, i), 9).padEnd(9)} ${pad(p.rec, 3)} ${pad(p.cyd, 4)} ${pad(p.ctd, 2)} ${pad(long.c[k][i] ?? 0, 2)} ${pad(p.tgt, 3)}`));
  side('DEFENSE', '     TKL TFL SK PD INT FF', (k) => men(k, (p) => p.tkl * 2 + (p.tfl ?? 0) * 2 + p.sk * 3 + (p.pd ?? 0) * 2 + p.pick * 4 + p.ff * 3).slice(0, 6).map(({ p, i }) => `${cut(who(k, i), 8).padEnd(8)} ${pad(p.tkl, 3)} ${pad(p.tfl ?? 0, 3)} ${pad(p.sk, 2)} ${pad(p.pd ?? 0, 2)} ${pad(p.pick, 3)} ${pad(p.ff, 2)}`)); // (GS-8 tackles for loss and passes defensed)
  side('PASS RUSH', '      PRS QBH  SK TFL', (k) => men(k, (p) => (p.prs ?? 0) * 2 + (p.qbh ?? 0) * 2 + p.sk * 3).slice(0, 6).map(({ p, i }) => `${cut(who(k, i), 9).padEnd(9)} ${pad(p.prs ?? 0, 3)} ${pad(p.qbh ?? 0, 3)} ${pad(p.sk, 3)} ${pad(p.tfl ?? 0, 3)}`)); // (GS-9 pressures and hits on the passer)
  side('AFTER CONTACT', '     CAR  YCO Y/C  BT', (k) => men(k, (p) => p.car + (p.bt ?? 0)).slice(0, 5).map(({ p, i }) => `${cut(who(k, i), 9).padEnd(9)} ${pad(p.car, 3)} ${pad(Math.round(p.yco ?? 0), 4)} ${pad(p.car ? ((p.yco ?? 0) / p.car).toFixed(1) : '-', 3)} ${pad(p.bt ?? 0, 3)}`)); // (GS-9 yards after first contact on the runs, tackles broken)
  const punts = [0, 1].map((k) => m.ev.filter((e) => e.act === 'punt' && e.off === k && e.res !== 'block'));
  side('KICKING', '        FG  LG  XP  PUNTS AVG', (k) => { const fgs = m.ev.filter((e) => e.act === 'fg' && e.kind === 'fg' && e.off === k), pats = m.ev.filter((e) => e.act === 'fg' && e.kind === 'pat' && e.off === k), pu = punts[k];
    return [`${cut(who(k, 22), 7).padEnd(7)} ${pad(`${fgs.filter((e) => e.good).length}/${fgs.length}`, 4)} ${pad(Math.max(0, ...fgs.filter((e) => e.good).map((e) => e.dist)), 3)} ${pad(`${pats.filter((e) => e.good).length}/${pats.length}`, 4)}  ${pad(pu.length, 3)} ${pad(pu.length ? (pu.reduce((a, e) => a + (e.dist || 0), 0) / pu.length).toFixed(1) : '-', 5)}`]; });
  // the scoring plays
  const scoring = [];
  for (const e of m.ev) { if (!(e.td || (e.act === 'fg' && e.kind === 'fg' && e.good) || e.safety)) continue; const k = e.safety ? 1 - e.off : e.act === 'punt' ? 1 - e.off : e.act === 'kick' ? (e.td === 1 ? e.off : e.rec) : e.pick6 ? 1 - e.off : e.off;
    const what = e.act === 'fg' ? `${e.dist} YD FIELD GOAL` : e.safety ? 'SAFETY' : e.pick6 ? 'INTERCEPTION RETURN' : e.act === 'punt' ? `PUNT RETURN${e.who != null ? ` ${cut(who(k, e.who), 8)}` : ''}` : e.act === 'kick' ? `KICKOFF RETURN${e.who != null ? ` ${cut(who(k, e.who), 8)}` : ''}` : e.act !== 'snap' ? 'RETURN' : e.lost ? 'FUMBLE RETURN' : e.kind === 'pass' ? `${e.yds} YD PASS ${cut(who(k, e.recBy ?? e.runner), 8)}` : `${e.yds} YD RUN ${cut(who(k, e.runner ?? e.car), 8)}`;
    scoring.push(ln(`${clock(e.q, e.t).padEnd(8)} ${code(k)} ${what}`, W), ln(`         ${code(1)} ${e.score?.[1] ?? ''} - ${code(0)} ${e.score?.[0] ?? ''}`, E)); }
  pages.push({ title: 'SCORING', lines: scoring.length ? scoring : [ln('NO SCORING')] });
  // the drives, play by play
  const pbp = []; let cur = -1;
  for (const e of m.ev) { if (!['snap', 'punt', 'fg'].includes(e.act)) continue; if (e.off !== cur && !(e.try || e.kind === 'pat')) { cur = e.off; pbp.push(hd(`${clock(e.q, e.t)}  ${code(e.off)} BALL`)); }
    const yl = e.yl <= 50 ? `${code(e.off)} ${e.yl}` : `${code(1 - e.off)} ${100 - e.yl}`;
    const what = e.act === 'punt' ? `PUNT ${e.dist}` : e.act === 'fg' ? (e.kind === 'pat' ? (e.good ? 'XP GOOD' : 'XP NO GOOD') : `FG ${e.dist} ${e.good ? 'GOOD' : 'NO'}`) : e.res === 'pen' ? `PENALTY ${e.yds}` : e.res === 'sack' ? `SACKED ${e.yds}` : e.res === 'int' ? 'INTERCEPTED' : e.kind === 'pass' ? (e.caught ? `PASS ${cut(who(e.off, e.recBy ?? e.runner), 7)} ${e.yds}` : 'PASS INCOMPLETE') : `RUN ${cut(who(e.off, e.runner ?? e.car), 7)} ${e.yds}`;
    pbp.push(ln(`${e.try ? 'TRY' : `${e.down}-${e.togo}`.padEnd(5)} ${yl.padEnd(6)} ${what}${e.td ? ' TD' : ''}`)); }
  pages.push({ title: 'PLAY BY PLAY', lines: pbp });
  return { pages, teams: [code(1), code(0)], score: [m.score[1], m.score[0]] };
}
// the channel: page and scroll its own (nav); draw as the set draws
export function statNetChannel(ev) {
  let sheet = null, page = 0, scroll = 0;
  const get = () => (sheet ??= sheetOf(ev));
  return { total: Infinity, statNet: true,
    nav(dp, ds) { const s = get(); page = (page + dp + s.pages.length) % s.pages.length; if (dp) scroll = 0; scroll = Math.max(0, Math.min(Math.max(0, s.pages[page].lines.length - ROWS), scroll + ds * (ROWS - 2))); },
    get where() { const s = get(); return { page, pages: s.pages.length, title: s.pages[page].title }; },
    draw(scr, sec) {
      const s = get(), pg = s.pages[page]; scr.fill(K);
      // (the network's band: the station's mark, the score, the page and its tabs)
      const L = lockupSize('small'); scr.rect(0, 0, SW, L.h + 3, S); logo(scr, 3, 1, 'small'); const sc = `${s.teams[0]} ${s.score[0]}  ${s.teams[1]} ${s.score[1]} FINAL`; scr.text(sc, SW - 3 - textWidth(sc), 4, W);
      scr.rect(0, L.h + 3, SW, 8, M); scr.text(`${pg.title}`, 4, L.h + 5, W); const pn = `${page + 1}/${s.pages.length}`; scr.text(pn, SW - 4 - textWidth(pn), L.h + 5, E);
      const top = L.h + 13;
      pg.lines.slice(scroll, scroll + ROWS).forEach((l, i) => { if (l.head) scr.rect(0, top + i * LINE - 1, SW, LINE, E); scr.text(l.text, 3, top + i * LINE, l.head ? K : l.tone); });
      if (pg.lines.length > ROWS) { const h = Math.max(6, Math.round(((SH - top) * ROWS) / pg.lines.length)), y = top + Math.round(((SH - top - h) * scroll) / Math.max(1, pg.lines.length - ROWS)); scr.rect(SW - 2, y, 2, h, H); }
      if (Math.floor(sec * 2) % 2 === 0) scr.rect(SW - 6, SH - 4, 2, 2, W); // (the cursor's blink: it is live)
    } };
}
void TOP;
