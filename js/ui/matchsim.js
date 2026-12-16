// Build → Match sim (docs/PLAYSIM.md): any two teams of a league, as their rosters stand now, played as a new game by
// the sport's own engine and broadcast as the Sports Book would air it, on a set with its own clock. The broadcast's
// parts that are not the live game (the commercials, the replays, the time between plays, the sideline stories, the
// build-up, the breaks) can each be switched off while it plays: the set runs on past them, and the whole game's
// timeline shows every part where it falls, the ones switched off dimmed. One match sim is kept at a time, to be saved
// as a file and shared, then dumped.
import { h, btn, toast } from './core.js';
import { t } from '../text.js';
import { tv } from './tv.js';
import * as GI from '../sport/gridiron.js';
import * as KB from '../sport/kickball.js';
import * as DH from '../sport/dribblehoops.js';
import * as GL from '../sport/globall.js';
import { GRID } from '../content/gridteams.js';
import { TEAMS } from '../content/teams.js';
import { HOOPS } from '../content/hoopteams.js';
import { HOME_CLUBS } from '../content/clubs.js';
import { gridironChannel } from './channels/gridiron.js';
import { kickballChannel } from './channels/kickball.js';
import { dribblehoopsChannel } from './channels/dribblehoops.js';
import { globallChannel } from './channels/globall.js';
import { labPage, labClock, transport, download } from './labkit.js';

const pair = (list, teams) => ({ teams, records: teams.map((i) => [list[i].w ?? 0, list[i].l ?? 0]), forms: teams.map((i) => list[i].form ?? 0) });
const SPORTS = {
  gridiron: { list: GRID, run: (seed, a, b, p) => GI.broadcast(GI.script(seed, [{ p, team: a }, { p: 1 - p, team: b }])), channel: (bc, a, b) => gridironChannel(bc, pair(GRID, [a, b])) },
  kickball: { list: TEAMS, run: (seed, a, b, p) => KB.broadcast(KB.script(seed, [{ p, team: a }, { p: 1 - p, team: b }])), channel: (bc, a, b) => kickballChannel(bc, pair(TEAMS, [a, b])) },
  dribblehoops: { list: HOOPS, run: (seed, a, b, p) => DH.broadcast(DH.script(seed, [{ p, team: a }, { p: 1 - p, team: b }])), channel: (bc, a, b) => dribblehoopsChannel(bc, pair(HOOPS, [a, b])) },
  globall: { list: HOME_CLUBS, run: (seed, a, b, p) => GL.broadcast(GL.script(seed, [{ p, club: a }, { p: 1 - p, club: b }])), channel: (bc, a, b) => { const w = pair(HOME_CLUBS, [a, b]); return globallChannel(bc, { clubs: w.teams, records: w.records, forms: w.forms }); } },
};
// the broadcast's parts: the live game (always on) and each kind of segment that is not it
export const CATS = ['live', 'line', 'between', 'replay', 'sideline', 'pregame', 'breaks', 'ads'];
const CAT_C = { live: '#4caf50', line: '#9ccc65', between: '#78909c', replay: '#ba68c8', sideline: '#ffa726', pregame: '#4fc3f7', breaks: '#b0bec5', ads: '#ef5350' };
const GI_CAT = { line: 'line', back: 'between', after: 'between', walkup: 'between', huddle: 'between', caller: 'between', signal: 'between', confer: 'between', timeout: 'between', warn: 'between', flag: 'between',
  bench: 'sideline', crowd: 'sideline', celebrate: 'sideline', pre: 'pregame', runout: 'pregame', intro: 'pregame', starter: 'pregame', desk: 'pregame', half: 'breaks', locker: 'breaks', race: 'breaks', fankick: 'breaks', final: 'breaks', result: 'breaks', whistle: 'breaks' };
const BREAK_SCENES = new Set(['card', 'desk', 'final', 'halftime', 'recap', 'stats', 'update', 'change']);
// what part of the broadcast a beat is (first: where the live game starts)
function catOf(sport, b, first) {
  if (b.kind === 'ad' || b.scene === 'ad') return 'ads';
  if (b.kind === 'replay' || b.kind === 'slowmo') return 'replay';
  if (b.e && b.kind === b.e.act) return b.kind === 'warn' ? 'between' : 'live';
  if (sport === 'gridiron' && GI_CAT[b.kind]) return GI_CAT[b.kind];
  if (b.t < first) return 'pregame';
  if (BREAK_SCENES.has(b.scene)) return 'breaks';
  if (b.scene === 'close' || b.scene === 'dugout' || b.cam === 'bench' || b.cam === 'crowd') return 'sideline';
  return 'between';
}
let CUR = null;
export const currentMatch = () => CUR;
const OFF = new Set(); // (the parts switched off, kept between sims)
let PICK = { sport: 'gridiron', a: 0, b: 1, p: 0.5, seed: null };

export function openMatchSim() {
  const page = labPage(t('ms.title'), [btn(t('ms.save'), () => save(), () => t('ms.save.tip'), 'small go'), btn(t('ms.dump'), () => { CUR = null; set.tune(null); set.power(false); draw(); toast(t('ms.dumped')); }, () => t('ms.dump.tip'), 'small danger')]);
  const clock = labClock(page.root, { step: 5 }); clock.speed = 1;
  const set = tv({ label: '' }), tl = h('canvas', { class: 'ms-timeline', height: 70 }), readout = h('div', { class: 'ms-readout mono' }), tipBox = h('div', { class: 'ps-card' });
  const teamSel = (k) => { const s = h('select', { onchange: (e) => { PICK[k] = +e.target.value; } }); const fill = () => { s.replaceChildren(...SPORTS[PICK.sport].list.map((x, i) => h('option', { value: i, text: x.name, ...(i === PICK[k] ? { selected: 'selected' } : {}) }))); }; fill(); s._fill = fill; return s; };
  const aSel = teamSel('a'), bSel = teamSel('b');
  const sportSel = h('select', { onchange: (e) => { PICK.sport = e.target.value; PICK.a = 0; PICK.b = 1; aSel._fill(); bSel._fill(); } }, ...Object.keys(SPORTS).map((k) => h('option', { value: k, text: t(`tuner.${k}`), ...(k === PICK.sport ? { selected: 'selected' } : {}) })));
  const seedIn = h('input', { type: 'number', placeholder: t('ps.seed.new'), value: PICK.seed ?? '', style: { width: '110px' }, onchange: (e) => { PICK.seed = e.target.value === '' ? null : +e.target.value >>> 0; } });
  const pIn = h('input', { type: 'range', min: 0.2, max: 0.8, step: 0.05, value: PICK.p, oninput: (e) => { PICK.p = +e.target.value; } });
  const go = btn(t('ms.generate'), () => generate(), () => t('ms.generate.tip'), 'go');
  const fld = (k, el) => h('label', { class: 'ps-field' }, h('span', { text: t(`ms.${k}`) }), el);
  const cats = h('div', { class: 'ms-cats' }), totals = h('small', { class: 'dim' });
  const tp = transport(clock, [1, 2, 4, 8, 16, 32]);
  const nextPlay = btn(t('ms.nextLive'), () => jump(1), () => t('ms.nextLive.tip'), 'small'), prevPlay = btn(t('ms.prevLive'), () => jump(-1), () => t('ms.prevLive.tip'), 'small');
  page.body.append(h('div', { class: 'ms-grid' },
    h('div', { class: 'ps-controls' }, fld('sport', sportSel), fld('home', aSel), fld('away', bSel), fld('fav', pIn), fld('seed', seedIn), go, h('h4', { text: t('ms.parts') }), h('p', { class: 'sub', text: t('ms.parts.about') }), cats, totals),
    h('div', { class: 'ps-main' }, h('div', { class: 'ms-set' }, set.el), readout, tp.el, h('div', { class: 'row' }, prevPlay, nextPlay), tl)), tipBox);

  function generate() {
    const S = SPORTS[PICK.sport]; if (PICK.a === PICK.b) return toast(t('ms.same'), 'warn');
    const seed = PICK.seed ?? ((Math.random() * 2 ** 31) >>> 0); go.disabled = true; go.textContent = t('ms.making');
    setTimeout(() => {
      try { const bc = S.run(seed, PICK.a, PICK.b, PICK.p), first = bc.beats.find((b) => b.e && b.kind === b.e.act)?.t ?? 0;
        CUR = { sport: PICK.sport, seed, teams: [PICK.a, PICK.b], p: PICK.p, bc, cat: bc.beats.map((b) => catOf(PICK.sport, b, first)), made: Date.now() };
        seedIn.value = String(seed); clock.end = bc.total; clock.seek(0); clock.playing = true;
        set.tune(S.channel(bc, PICK.a, PICK.b), () => clock.t); set.power(true, true); skip(); draw();
      } catch (e) { console.error(e); toast(t('ms.failed', { why: e.message }), 'warn'); }
      go.disabled = false; go.textContent = t('ms.generate');
    }, 30);
  }
  function save() {
    if (!CUR) return toast(t('ms.none'), 'warn'); const { bc, sport, seed, teams, p } = CUR, L2 = SPORTS[sport].list;
    download(`match-sim-${sport}-${seed}.json`, JSON.stringify({ kind: 'match-sim', version: 1, made: new Date(CUR.made).toISOString(), sport, seed, fav: p, teams: teams.map((i) => ({ index: i, name: L2[i].name })), partsOff: [...OFF],
      total: bc.total, score: bc.match?.score, segments: bc.beats.map((b, i) => ({ t: Math.round(b.t * 100) / 100, dur: Math.round(b.dur * 100) / 100, kind: b.kind, scene: b.scene, cam: b.cam, part: CUR.cat[i], q: b.q, score: b.score, ev: b.e ? (bc.match?.ev || []).indexOf(b.e) : -1 })), match: bc.match }));
    toast(t('ms.saved'));
  }
  // (the beat at a time on the broadcast, its index)
  const beatAt = (x) => { const B = CUR.bc.beats; let lo = 0, hi = B.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (B[mid].t <= x) lo = mid; else hi = mid - 1; } return lo; };
  // (a part switched off is played past: the set runs on to the next beat of a part that is on)
  function skip() {
    if (!CUR || !OFF.size) return; const B = CUR.bc.beats; let i = beatAt(clock.t); if (!OFF.has(CUR.cat[i])) return;
    while (i < B.length && OFF.has(CUR.cat[i])) i++; clock.seek(i < B.length ? B[i].t + 1e-3 : CUR.bc.total);
  }
  function jump(d) { if (!CUR) return; const B = CUR.bc.beats; let i = beatAt(clock.t) + d; while (i >= 0 && i < B.length && !(CUR.cat[i] === 'live' && B[i].e && (d < 0 || B[i].t > clock.t + 0.5))) i += d; if (i >= 0 && i < B.length) clock.seek(B[i].t + 1e-3); }
  function drawCats() {
    const sum = Object.fromEntries(CATS.map((c) => [c, 0])); if (CUR) CUR.bc.beats.forEach((b, i) => { sum[CUR.cat[i]] += b.dur; });
    const mins = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    cats.replaceChildren(...CATS.map((c) => h('label', { class: `ms-cat${c === 'live' ? ' locked' : ''}`, tip: () => t(`ms.cat.${c}.tip`) }, h('input', { type: 'checkbox', ...(OFF.has(c) ? {} : { checked: 'checked' }), ...(c === 'live' ? { disabled: 'disabled' } : {}), onchange: (e) => { if (e.target.checked) OFF.delete(c); else OFF.add(c); skip(); drawCats(); } }),
      h('i', { style: { background: CAT_C[c] } }), h('span', { text: t(`ms.cat.${c}`) }), h('small', { class: 'dim', text: CUR ? mins(sum[c]) : '' }))));
    totals.textContent = CUR ? t('ms.totals', { all: mins(CUR.bc.total), on: mins(CATS.filter((c) => !OFF.has(c)).reduce((s, c) => s + sum[c], 0)) }) : '';
  }
  function drawTimeline(x) {
    const W = Math.max(300, tl.parentNode?.clientWidth || 600), g = tl.getContext('2d'); if (tl.width !== W) tl.width = W; const H = tl.height; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, H);
    if (!CUR) return; const B = CUR.bc.beats, T = CUR.bc.total, X = (s) => (s / T) * W;
    B.forEach((b, i) => { const c = CUR.cat[i], off = OFF.has(c), y = 14 + CATS.indexOf(c) * 5; g.fillStyle = CAT_C[c]; g.globalAlpha = off ? 0.18 : 0.9; g.fillRect(X(b.t), y, Math.max(1, X(b.dur)), 5); g.globalAlpha = off ? 0.08 : 0.35; g.fillRect(X(b.t), 0, Math.max(1, X(b.dur)), 12); }); g.globalAlpha = 1;
    // (the periods and the scores: a tick where the score changes, a line where a period starts)
    g.font = '10px system-ui'; g.fillStyle = '#fff'; let q = null, sc = '';
    for (const b of B) { if (b.q != null && b.q !== q) { q = b.q; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(X(b.t), 0, 1, H); g.fillText(`Q${q}`, X(b.t) + 2, H - 3); } const s = (b.score || []).join('-'); if (s && s !== sc) { if (sc) { g.fillStyle = '#ffd34d'; g.fillRect(X(b.t) - 1, 0, 2, 12); } sc = s; } }
    g.fillStyle = '#fff'; g.fillRect(X(x) - 1, 0, 2, H);
  }
  tl.addEventListener('click', (e) => { if (!CUR) return; const r = tl.getBoundingClientRect(); clock.seek(((e.clientX - r.left) / r.width) * CUR.bc.total); });
  tl.addEventListener('pointermove', (e) => { if (!CUR) return; const r = tl.getBoundingClientRect(), s = ((e.clientX - r.left) / r.width) * CUR.bc.total, i = beatAt(s), b = CUR.bc.beats[i];
    tipBox.innerHTML = `<b>${t(`ms.cat.${CUR.cat[i]}`)}</b> · ${b.kind}${b.cam ? ` · ${b.cam}` : ''}<br><span class="dim">${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}${b.q != null ? ` · Q${b.q}` : ''}${b.score ? ` · ${b.score.join('-')}` : ''}${OFF.has(CUR.cat[i]) ? ` · ${t('ms.skipped')}` : ''}</span>`;
    tipBox.style.display = 'block'; tipBox.style.left = `${Math.min(window.innerWidth - 240, e.clientX + 12)}px`; tipBox.style.top = `${e.clientY - 60}px`; });
  tl.addEventListener('pointerleave', () => { tipBox.style.display = 'none'; });
  function draw() { drawCats(); page.info.textContent = CUR ? t('ms.info', { a: SPORTS[CUR.sport].list[CUR.teams[0]].name, b: SPORTS[CUR.sport].list[CUR.teams[1]].name, seed: CUR.seed }) : ''; }
  clock.tick((x) => { if (CUR && clock.playing) skip(); drawTimeline(clock.t); if (!CUR) { readout.textContent = t('ms.about'); return; } const b = CUR.bc.beats[beatAt(clock.t)];
    readout.textContent = `${t(`ms.cat.${CUR.cat[beatAt(clock.t)]}`)} · ${b.kind}${b.q != null ? ` · Q${b.q}` : ''}${b.score ? ` · ${b.score.join(' – ')}` : ''}`; });
  if (CUR) { clock.end = CUR.bc.total; set.tune(SPORTS[CUR.sport].channel(CUR.bc, ...CUR.teams), () => clock.t); set.power(true, true); }
  draw();
}
