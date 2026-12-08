// TV-21 The Stat Network: once a Grid Iron game is over, its site comes up under the big board's set while the post-game
// show runs on it: tabs for the box score, the scoring, the whole play by play (drive by drive, each opened or shut)
// and the review (the game's numbers against the trends that usually decide one). Built from the game as it was played
// (its seed plays it the same again), so every line is the game's own.
import { h, btn } from './core.js';
import * as GI from '../sport/gridiron.js';
import { GRID } from '../content/gridteams.js';
import { t as tx } from '../text.js';

const CACHE = new Map();
const clock = (q, secs) => { const left = Math.max(0, Math.round(GI.quarterSecs(q) - secs)); return `${q > 4 ? 'OT' : `Q${q}`} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
const ordD = (d) => ['1st', '2nd', '3rd', '4th'][d - 1] || `${d}th`;
export function statSite(run, ev) {
  if (ev.sport !== 'gridiron' || !ev.match) return null;
  if (CACHE.has(ev.key)) return CACHE.get(ev.key);
  let m; try { m = GI.script(ev.match.seed, ev.field, false, true); } catch { return null; }
  const teams = ev.field.map((x) => GRID[x.team ?? 0]), code = (k) => teams[k]?.code ?? '?', who = (k, i) => (i != null && i >= 0 ? (teams[k]?.squad[i] || teams[k]?.bench?.[i - teams[k].squad.length])?.name ?? '' : '');
  const spot = (k, yl) => (yl <= 50 ? `${code(k)} ${yl}` : `${code(1 - k)} ${100 - yl}`);
  const line = (e) => { const k = e.off;
    if (e.act === 'snap') { const head = e.try ? tx('site.try') : `${ordD(e.down)} & ${e.yl + e.togo >= 100 ? 'goal' : e.togo} at ${spot(k, e.yl)}`;
      const r = e.res === 'pen' ? tx('site.pen', { n: e.yds }) : e.res === 'sack' ? tx('site.sack', { n: Math.abs(e.yds || 0) }) : e.res === 'int' ? tx('site.int', { name: who(1 - k, e.picked >= 0 ? e.picked : e.tk) }) : e.kind === 'pass' ? (e.caught ? tx('site.catch', { name: who(k, e.recBy ?? e.runner ?? e.car), n: e.yds || 0 }) : tx('site.inc')) : tx('site.run', { name: who(k, e.runner ?? e.car), n: e.yds || 0 });
      return `${head} · ${r}${e.td ? ` · ${tx('site.td')}` : ''}${e.lost && e.res === 'fum' ? ` · ${tx('site.fum')}` : ''}`; }
    if (e.act === 'punt') return tx('site.punt', { n: e.dist ?? 0 });
    if (e.act === 'fg') return e.kind === 'pat' ? tx(e.good ? 'site.xp' : 'site.xpno') : tx(e.good ? 'site.fg' : 'site.fgno', { n: e.dist });
    if (e.act === 'kick') return tx('site.kick');
    return null; };
  const plays = m.ev.filter((e) => ['snap', 'punt', 'fg', 'kick'].includes(e.act));
  // (drives: a side's plays in a row, from a kick or a change of hands to the next)
  const drives = []; let cur = null;
  for (const e of plays) { if (e.act === 'kick') { cur = null; continue; } if (cur && (e.try || (e.act === 'fg' && e.kind === 'pat'))) { cur.plays.push(e); continue; } /* (the try goes with the drive that scored) */ if (!cur || cur.k !== e.off) { cur = { k: e.off, q: e.q, t: e.t, yl: e.yl, plays: [], yds: 0, end: '' }; drives.push(cur); } cur.plays.push(e); if (e.act === 'snap' && !e.try) cur.yds += e.yds || 0; cur.end = e.td ? tx('site.end.td') : e.act === 'punt' ? tx('site.end.punt') : e.act === 'fg' && e.kind === 'fg' ? tx(e.good ? 'site.end.fg' : 'site.end.fgno') : e.res === 'int' || (e.res === 'fum' && e.lost) ? tx('site.end.to') : cur.end; }
  const S = m.stats, P = m.players;
  const row = (lab, a, b) => h('tr', {}, h('th', { text: lab }), h('td', { class: 'num', text: String(a) }), h('td', { class: 'num', text: String(b) }));
  const top = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.round((s || 0) % 60)).padStart(2, '0')}`;
  const box = h('div', { class: 'site-pane' },
    h('table', { class: 'site-t' }, h('tr', {}, h('th', {}), h('th', { text: code(0) }), h('th', { text: code(1) })),
      row(tx('site.s.score'), m.score[0], m.score[1]), row(tx('site.s.yds'), S[0].yds, S[1].yds), row(tx('site.s.pass'), S[0].pass, S[1].pass), row(tx('site.s.rush'), S[0].rush, S[1].rush), row(tx('site.s.first'), S[0].first, S[1].first),
      row(tx('site.s.third'), `${S[0].third}/${S[0].thirdAtt}`, `${S[1].third}/${S[1].thirdAtt}`), row(tx('site.s.to'), S[0].to, S[1].to), row(tx('site.s.sacks'), S[0].sacks, S[1].sacks), row(tx('site.s.pen'), `${S[0].pen}-${S[0].penYds}`, `${S[1].pen}-${S[1].penYds}`), row(tx('site.s.top'), top(S[0].top), top(S[1].top))),
    ...[0, 1].map((k) => { const lead = (f, fmt) => P[k].map((p, i) => ({ p, i })).filter(({ p }) => f(p) > 0).sort((a, b) => f(b.p) - f(a.p)).slice(0, 2).map(({ p, i }) => h('li', { text: `${who(k, i)} ${fmt(p)}` }));
      return h('div', { class: 'site-lead' }, h('b', { text: teams[k].name }), h('ul', {}, ...lead((p) => p.att, (p) => tx('site.l.pass', { c: p.cmp, a: p.att, y: p.pyd, td: p.ptd, i: p.int })), ...lead((p) => p.ryd + p.car, (p) => tx('site.l.rush', { c: p.car, y: p.ryd, td: p.rtd })), ...lead((p) => p.cyd + p.rec, (p) => tx('site.l.rec', { c: p.rec, y: p.cyd, td: p.ctd })), ...lead((p) => p.tkl * 2 + p.sk * 3 + p.pick * 4, (p) => tx('site.l.def', { t: p.tkl, s: p.sk, i: p.pick })))); }));
  const scoring = h('div', { class: 'site-pane' }, h('ul', { class: 'site-list' }, ...m.ev.filter((e) => e.td || (e.act === 'fg' && e.good && e.kind === 'fg') || e.safety).map((e) => { const k = e.safety ? 1 - e.off : e.act === 'punt' ? 1 - e.off : e.act === 'kick' ? (e.td === 1 ? e.off : e.rec) : e.pick6 ? 1 - e.off : e.off;
    return h('li', {}, h('small', { class: 'dim', text: clock(e.q, e.t) }), ` ${code(k)} · ${line(e) ?? ''}${e.score ? ` · ${code(0)} ${e.score[0]}-${e.score[1]} ${code(1)}` : ''}`); })));
  const pbp = h('div', { class: 'site-pane' }, ...drives.map((d) => { const body = h('ol', { class: 'site-drive', style: { display: 'none' } }, ...d.plays.map((e) => h('li', {}, h('small', { class: 'dim', text: clock(e.q, e.t) }), ` ${line(e) ?? ''}`)));
    const head = btn(`${clock(d.q, d.t)} · ${code(d.k)} from ${spot(d.k, d.yl)} · ${d.plays.length} ${tx('site.plays')}, ${d.yds} ${tx('site.yds')}${d.end ? ` · ${d.end}` : ''}`, () => { body.style.display = body.style.display === 'none' ? '' : 'none'; }, () => tx('site.drive.tip'), 'small site-dh');
    return h('div', { class: 'site-dr' }, head, body); }));
  // (the review: the game against the trends that usually decide one)
  const w = m.score[0] >= m.score[1] ? 0 : 1, l = 1 - w, notes = [];
  if (S[w].to < S[l].to) notes.push(tx('site.r.to', { team: teams[w].name, a: S[w].to, b: S[l].to }));
  if (S[w].rush > S[l].rush + 40) notes.push(tx('site.r.rush', { team: teams[w].name, n: S[w].rush }));
  if (S[l].yds > S[w].yds) notes.push(tx('site.r.yds', { team: teams[l].name, n: S[l].yds }));
  if (S[w].thirdAtt && S[w].third / S[w].thirdAtt >= 0.45) notes.push(tx('site.r.third', { team: teams[w].name, a: S[w].third, b: S[w].thirdAtt }));
  if (S[l].sacks >= 4) notes.push(tx('site.r.sacks', { team: teams[w].name, n: S[l].sacks }));
  if (Math.abs(m.score[0] - m.score[1]) <= 3) notes.push(tx('site.r.close'));
  if (!notes.length) notes.push(tx('site.r.plain', { team: teams[w].name }));
  const review = h('div', { class: 'site-pane' }, h('ul', { class: 'site-list' }, ...notes.map((x) => h('li', { text: x }))));
  const panes = { box, scoring, pbp, review }, tabs = h('div', { class: 'site-tabs' });
  const show = (k) => { for (const [n, p] of Object.entries(panes)) p.style.display = n === k ? '' : 'none'; for (const b of tabs.children) b.classList.toggle('on', b.dataset.k === k); };
  for (const k of Object.keys(panes)) { const b = btn(tx(`site.tab.${k}`), () => show(k), () => tx(`site.tab.${k}.tip`), 'small'); b.dataset.k = k; tabs.append(b); }
  const el = h('div', { class: 'statsite' }, h('div', { class: 'site-top' }, h('b', { class: 'site-brand', text: tx('site.brand') }), h('span', { text: `${teams[0].name} ${m.score[0]}, ${teams[1].name} ${m.score[1]}` })), tabs, ...Object.values(panes));
  show('box'); CACHE.set(ev.key, el); if (CACHE.size > 6) CACHE.delete(CACHE.keys().next().value); return el;
}
