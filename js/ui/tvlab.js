// The TV lab (tv.html): one Prize Packing match (or Globall's, docs/GLOBALL.md, or Kickball's, docs/KICKBALL.md) on a Sports Book TV with a clock you control — play, pause, speed,
// scrub, jump to any beat — and a small wall of sets (off, a test card, live) to see the glow. For checking each
// requirement in docs/SPORTS-TV.md by eye; and FastCar (docs/FASTCAR.md): its qualifying show and a race, each with
// its segments and the director's shots to jump to. A developer page: not part of the game.
import { h } from './core.js';
import { tv } from './tv.js';
import { packingChannel, studioChannel, HEAD_LOOK } from './channels/packing.js';
import { script, broadcast, frame, PARTS } from '../sport/packing.js';
import { PACKERS, rivalsOf } from '../data.js';
import { packerRecord, packerStats, driverCard } from '../run.js';
import { fastcarChannel, qualiChannel } from './channels/fastcar.js';
import { qualiShow, raceShow, frame as fcFrame, shotAt } from '../sport/fastcar-broadcast.js';
import { qualify, script as fcScript } from '../sport/fastcar.js';
import { CIRCUIT } from '../sport/track.js';
import { DRIVERS } from '../content/drivers.js';
import { globallChannel, globallStudio } from './channels/globall.js';
import { script as glScript, broadcast as glBroadcast } from '../sport/globall.js';
import { CLUBS } from '../content/clubs.js';
import { kickballChannel, kickballStudio } from './channels/kickball.js';
import { dribblehoopsChannel, dribblehoopsStudio } from './channels/dribblehoops.js';
import { script as dhScript, broadcast as dhBroadcast, periodSecs } from '../sport/dribblehoops.js';
import { gridironChannel, gridironStudio } from './channels/gridiron.js';
import { script as giScript, broadcast as giBroadcast, quarterSecs } from '../sport/gridiron.js';
import { GRID } from '../content/gridteams.js';
import { HOOPS } from '../content/hoopteams.js';
import { script as kbScript, broadcast as kbBroadcast } from '../sport/kickball.js';
import { TEAMS } from '../content/teams.js';
import { cardChannel, paddockChannel, castsOf } from './channels/beastrace.js';
import { blendBench, BENCH_POSES } from './blendbench.js';
import { fitBench, FIT_MOVES } from './fitbench.js';
import { drawSpot } from './channels/ads.js';
import { AD_EACH, ADS } from '../sport/packing.js';
import { BRANDS, brandOfAd } from '../content/brands.js';
import { cardShow, paddockShow, frame as brFrame } from '../sport/beastrace-broadcast.js';
import { segAt as cardAt } from '../sport/fastcar-broadcast.js';
import { meet as brMeet, script as brScript, runnersOf, GOINGS } from '../sport/beastrace.js';

const q = new URLSearchParams(location.search), gl = q.get('gl') !== '0';
let seed = Number(q.get('seed') || 7), fav = Number(q.get('p') || 0.6);
let sec = 0, speed = 1, playing = true, bc, names, who, last = performance.now(), mode = 'packing', fshow = null, end = 0;
const lab = document.getElementById('lab');
const main = tv({ gl, label: 'Prize Packing' }), wall = [tv({ gl, label: 'Grid Iron' }), tv({ gl, label: 'FastCar' }), tv({ gl, label: 'Prize Packing' })];
const slider = h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: 0, oninput: (e) => { sec = Number(e.target.value); } });
const readout = h('div', { class: 'readout' }), beats = h('div', { class: 'beats' });
const btnEl = (text, on) => h('button', { class: 'btn small', onclick: on, text });
const num = (label, value, on, attrs = {}) => h('label', {}, label, h('input', { type: 'number', value, style: { width: '80px' }, onchange: (e) => on(Number(e.target.value)), ...attrs }));

function load() {
  const a = PACKERS[seed % PACKERS.length], rv = rivalsOf(a), pick = [a, rv[(seed * 7 + 3) % rv.length]]; // (a pair of one weight class)
  who = { names: pick.map((x) => x.name), animals: pick.map((x) => x.animal), records: pick.map((x) => packerRecord(x.name)), streaks: pick.map((x) => packerStats(x.name).s) }; names = who.names;
  mode = 'packing'; bc = broadcast(script(seed, [{ p: fav }, { p: 1 - fav }])); sec = 0; slider.max = end = bc.total;
  main.tune(packingChannel(bc, who), () => sec, () => {}); wall[2].tune(packingChannel(bc, who), () => sec);
  wall[1].tune(qualiChannel(qualiShow(qualify(seed, DRIVERS), seed)), () => sec);
  beats.replaceChildren(...bc.beats.map((b, i) => h('div', { 'data-i': i, onclick: () => { sec = b.t + 0.01; }, text: `${b.t.toFixed(1).padStart(6)}s ${b.kind.padEnd(8)} ${String(b.pose).padEnd(14)} ref:${b.ref}${b.ex ? `  ${b.ex.res} ${PARTS[b.ex.move]}${b.ex.hold ? ` (${b.ex.hold})` : ''}` : ''}` })));
}
// FastCar: its qualifying show (before a bet) or a race (from the bet); the list shows the segments, and for a race
// the director's shots, each a place to jump to
let trackId = CIRCUIT[0];
function loadFastcar(kind) {
  const q = qualify(seed, DRIVERS, trackId); mode = kind; sec = 0;
  if (kind === 'quali') { fshow = qualiShow(q, seed); main.tune(qualiChannel(fshow), () => sec); end = fshow.loopFrom + fshow.loopLen; }
  else { fshow = raceShow(fcScript(seed, null, trackId)); main.tune(fastcarChannel(fshow, q.grid, { cards: Object.fromEntries(DRIVERS.map((d) => [d.name, driverCard(d.name, fshow.track, 1)])) }), () => sec); end = fshow.total; }
  slider.max = end;
  const segRows = fshow.segs.map((g) => [g.t, `${g.t.toFixed(1).padStart(6)}s ${g.kind}${g.who != null ? `  ${DRIVERS[g.who].num} ${DRIVERS[g.who].name}` : ''}`]);
  const shotRows = kind === 'race' ? fshow.shots.map((x) => [fshow.t0 + x.t0, `${(fshow.t0 + x.t0).toFixed(1).padStart(6)}s   shot ${x.cam.padEnd(9)} car ${String(DRIVERS[q.grid[x.car]].num).padStart(2)}  ${x.why}`]) : [];
  jumpList(segRows.concat(shotRows));
}
// places in a show to jump to, in order: [seconds, what]
function jumpList(rows) { beats.replaceChildren(...rows.sort((a, c) => a[0] - c[0]).map(([at, text]) => h('div', { onclick: () => { sec = at + 0.01; }, text }))); }
// a broadcast's beats, each a place to jump to (more: what else to say of a beat)
const listBeats = (bc, more) => beats.replaceChildren(...bc.beats.map((x) => h('div', { onclick: () => { sec = x.t + 0.01; }, text: `${x.t.toFixed(1).padStart(6)}s ${x.kind.padEnd(10)} ${x.scene.padEnd(8)}${more(x)}` })));
// Globall (docs/GLOBALL.md): a match (from the bet) with its beats to jump to, or the studio show (before a bet)
// the transition bench (AN-9): two poses and the blend between them
const bench = { a: 'gait 72', b: 'brake', secs: 0.3 };
// the House's commercials (ui/channels/ads.js): every spot one after another, each a place to jump to
function loadAds() { mode = 'ads'; sec = 0; end = slider.max = AD_EACH * ADS; main.tune({ total: end, draw: (scr, s) => drawSpot(scr, Math.floor(s / AD_EACH) % ADS, s % AD_EACH) }, () => sec); jumpList([...Array(ADS).keys()].map((n) => [n * AD_EACH, `${String(n * AD_EACH).padStart(6)}s spot ${n}  ${brandOfAd(n)}${BRANDS[brandOfAd(n)].room ? ` (${BRANDS[brandOfAd(n)].room})` : ''}`])); }
// the fit bench (FT-9): a move shaped by the play, at a setting, or sweeping through them
const fit = { move: Object.keys(FIT_MOVES)[0], v: -1 };
function loadFit() { mode = 'fit'; sec = 0; end = slider.max = 3600; main.tune(fitBench(fit), () => sec); beats.replaceChildren(); }
function loadBench() { mode = 'bench'; sec = 0; end = slider.max = 3600; main.tune(blendBench(bench), () => sec); beats.replaceChildren(); }
let gbc = null;
function loadGloball(kind) {
  mode = kind === 'glcams' ? 'globall' : kind; sec = 0; const a = seed % CLUBS.length, b = (a + 1 + (seed % (CLUBS.length - 1))) % CLUBS.length;
  if (kind === 'glstudio') { main.tune(globallStudio(seed), () => sec); end = slider.max = 900; beats.replaceChildren(); return; }
  gbc = glBroadcast(glScript(seed, [{ p: fav }, { p: 1 - fav }])); end = slider.max = gbc.total;
  main.tune(globallChannel(gbc, { clubs: [a, b], records: [CLUBS[a].w, CLUBS[b].w].map((w, i) => [w, [CLUBS[a].l, CLUBS[b].l][i]]), forms: [CLUBS[a].form, CLUBS[b].form] }, { cams: kind === 'glcams' }), () => sec); // (glcams: the whole match from the highlights' cameras, GB-23)
  listBeats(gbc, (x) => `${x.e?.res ? ` ${x.e.res}` : ''}${x.close ? ` (${x.close})` : ''}`);
}
// (a team game's two sides for this seed, of a league of n; and its studio show on the set)
const pairOf = (n) => { const a = seed % n; return [a, (a + 1 + (seed % (n - 1))) % n]; };
const priced = (teams) => teams.map((team, i) => ({ p: i ? 1 - fav : fav, team })), whoOf = (teams, list) => ({ teams, records: teams.map((i) => [list[i].w, list[i].l]), forms: teams.map((i) => list[i].form) });
const studioOn = (ch) => { main.tune(ch, () => sec); end = slider.max = 900; beats.replaceChildren(); };
// Kickball (docs/KICKBALL.md): a match with every roll, play and change to jump to, or the studio show (before a bet)
function loadKickball(kind) {
  mode = kind === 'kbcams' ? 'kickball' : kind; sec = 0; const teams = pairOf(TEAMS.length);
  if (kind === 'kbstudio') return studioOn(kickballStudio(seed));
  gbc = kbBroadcast(kbScript(seed, priced(teams))); end = slider.max = gbc.total;
  main.tune(kickballChannel(gbc, whoOf(teams, TEAMS), { cams: kind === 'kbcams' }), () => sec); // (kbcams: every play from the replays' cameras, KB-22)
  listBeats(gbc, (x) => `${x.cam ? `${x.cam} ` : ''}${x.e ? `${x.half ? 'bot' : 'top'} ${x.inn}  ${x.e.res}${x.e.play ? ` ${x.e.play.kind} ${x.e.play.res}` : ''}${x.e.end ? ` (${x.e.end})` : ''}` : ''}`);
}
// DribbleHoops (docs/DRIBBLEHOOPS.md): a match with every play to jump to, or the studio show (before a bet)
function loadHoops(kind) {
  mode = kind; sec = 0; const teams = pairOf(HOOPS.length);
  if (kind === 'dhstudio') return studioOn(dribblehoopsStudio(seed));
  gbc = dhBroadcast(dhScript(seed, priced(teams))); end = slider.max = gbc.total;
  main.tune(dribblehoopsChannel(gbc, whoOf(teams, HOOPS)), () => sec);
  listBeats(gbc, (x) => `${x.cam !== 'court' ? `${x.cam} ` : ''}${x.rp ? 'replay ' : ''}${x.e && x.kind === x.e.act ? `Q${x.q}  ${[x.e.pick, x.e.def, x.e.kind, x.e.look, x.e.res, x.e.play].filter(Boolean).join(' ')}` : ''}`);
}
// Grid Iron (docs/GRIDIRON.md): a game with every play to jump to, or the studio show (before a bet)
function loadGrid(kind) {
  mode = kind; sec = 0; const teams = pairOf(GRID.length);
  if (kind === 'gistudio') return studioOn(gridironStudio(seed));
  gbc = giBroadcast(giScript(seed, priced(teams))); end = slider.max = gbc.total;
  main.tune(gridironChannel(gbc, whoOf(teams, GRID)), () => sec);
  listBeats(gbc, (x) => `${x.cam !== 'main' ? `${x.cam} ` : ''}${x.rp ? 'replay ' : ''}${x.e && x.kind === x.e.act ? `Q${x.q}  ${[x.e.o, x.e.def, x.e.kind, x.e.res, x.e.yds != null ? `${x.e.yds} yds` : ''].filter(Boolean).join(' ')}` : ''}`);
}
// Beast Racing (docs/BEASTRACE.md): the paddock show for the whole card (before a bet), or the card's races one after
// another as a ticket on every race would show them, with its segments, the director's shots and every call to jump to
let bshow = null, bcard = null;
function loadBeast(kind) {
  const M = brMeet(seed), whos = castsOf(M); bcard = M.races[0]; mode = kind; sec = 0;
  if (kind === 'paddock') { bshow = paddockShow(seed, M); main.tune(paddockChannel(bshow, whos), () => sec); end = slider.max = bshow.loop; beats.replaceChildren(...bshow.segs.map((g) => h('div', { onclick: () => { sec = g.t + 0.01; }, text: `${g.t.toFixed(1).padStart(6)}s ${g.kind}${g.race != null ? ` R${g.race + 1}` : ''}${g.who != null ? `  ${whos[g.race].runners[g.who].num} ${whos[g.race].runners[g.who].name}` : ''}` }))); return; }
  bshow = cardShow(M.races.map((c, race) => ({ m: brScript((seed ^ Math.imul(race + 1, 0x632be5ab)) >>> 0, runnersOf(c), c), race, of: M.races.length })), seed); main.tune(cardChannel(bshow, whos), () => sec); end = slider.max = bshow.total;
  const rows = bshow.segs.map((g) => [g.t, `${g.t.toFixed(1).padStart(6)}s ${g.part >= 0 ? `R${bshow.parts[g.part].race + 1} ` : ''}${g.kind}`]);
  for (const p of bshow.parts) { const w = whos[p.race], o = p.t + p.show.t0; rows.push(...p.show.shots.map((x) => [o + x.t0, `${(o + x.t0).toFixed(1).padStart(6)}s   shot ${x.cam.padEnd(5)} ${x.why}`]), ...p.show.calls.map((x) => [o + x.t, `${(o + x.t).toFixed(1).padStart(6)}s     call ${x.key}${x.i != null ? ` ${w.runners[x.i].name}` : ''}`])); }
  jumpList(rows.sort((a, b) => a[0] - b[0]));
}
const play = btnEl('Pause', () => { playing = !playing; play.textContent = playing ? 'Pause' : 'Play'; });
lab.append(h('div', { class: 'lab' },
  h('div', {}, main.el,
    h('div', { class: 'ctl' }, play, ...[0.25, 1, 2, 4, 8, 16].map((s) => btnEl(`${s}×`, () => { speed = s; })),
      btnEl('Power', () => main.power(!main.on)), btnEl('Heads: outline', (e) => { HEAD_LOOK.style = HEAD_LOOK.style === 'outline' ? 'shade' : 'outline'; e.target.textContent = `Heads: ${HEAD_LOOK.style}`; }), btnEl(gl ? 'CRT off' : 'CRT on', () => { q.set('gl', gl ? '0' : '1'); location.search = q; })),
    h('div', { class: 'ctl' }, slider),
    h('div', { class: 'ctl' }, num('Seed', seed, (v) => { seed = v; load(); }), num('Favourite odds', fav, (v) => { fav = v; load(); }, { step: 0.05, min: 0.05, max: 0.95 }), btnEl('Next match', () => { seed++; load(); }), btnEl('Studio (before a bet)', () => { sec = 0; slider.max = 600; main.tune(studioChannel(seed), () => sec); }), btnEl('Match', () => load())),
    h('div', { class: 'ctl' }, h('select', { onchange: (e) => { trackId = e.target.value; loadFastcar(mode === 'quali' ? 'quali' : 'race'); } }, ...CIRCUIT.map((id) => h('option', { value: id, text: id }))), btnEl('Commercials', () => loadAds()), btnEl('FastCar: qualifying (before a bet)', () => loadFastcar('quali')), btnEl('Globall: match', () => loadGloball('globall')), btnEl('Globall: studio (before a bet)', () => loadGloball('glstudio')), btnEl("Globall: the highlights' cameras", () => loadGloball('glcams')), btnEl('Kickball: match', () => loadKickball('kickball')), btnEl('Kickball: studio (before a bet)', () => loadKickball('kbstudio')), btnEl("Kickball: the replays' cameras", () => loadKickball('kbcams')), btnEl('Grid Iron: match', () => loadGrid('gridiron')), btnEl('Grid Iron: studio (before a bet)', () => loadGrid('gistudio')), btnEl('DribbleHoops: match', () => loadHoops('dribblehoops')), btnEl('DribbleHoops: studio (before a bet)', () => loadHoops('dhstudio')), btnEl('FastCar: race', () => loadFastcar('race')), btnEl('Beast Racing: paddock (before a bet)', () => loadBeast('paddock')), btnEl('Beast Racing: race', () => loadBeast('beast'))),
    h('div', { class: 'ctl' }, btnEl('Transition bench', () => loadBench()), h('select', { onchange: (e) => { bench.a = e.target.value; loadBench(); } }, ...BENCH_POSES.map((k) => h('option', { value: k, text: k, selected: k === bench.a }))), h('select', { onchange: (e) => { bench.b = e.target.value; loadBench(); } }, ...BENCH_POSES.map((k) => h('option', { value: k, text: k, selected: k === bench.b }))), num('Blend secs', bench.secs, (v) => { bench.secs = v; }, { step: 0.05, min: 0.05, max: 3 })),
    h('div', { class: 'ctl' }, btnEl('Fit bench', () => loadFit()), h('select', { onchange: (e) => { fit.move = e.target.value; loadFit(); } }, ...Object.keys(FIT_MOVES).map((k) => h('option', { value: k, text: k }))),
      h('input', { type: 'range', min: 0, max: 100, value: 50, oninput: (e) => { fit.v = Number(e.target.value) / 100; } }), btnEl('Sweep', () => { fit.v = -1; })),
    readout,
    h('div', { class: 'book-wall' }, wall.map((s) => s.el))),
  beats));
load(); main.power(true); wall[1].power(true); wall[2].power(true);
// the lab's clock: runs at the chosen speed while playing, and the readout follows it
(function tick(now) {
  if (playing) sec = Math.min(end, sec + ((now - last) / 1000) * speed); last = now;
  slider.value = sec;
  // (a team game: its beat and the game as it stands, or the studio show)
  const teamGame = (studio, say) => { const g = studio ? null : frame(gbc, sec); readout.textContent = `${sec.toFixed(1)} / ${end.toFixed(1)}s${g ? `   beat ${g.i} ${g.b.kind} (${g.b.scene})   ${say(g, gbc.match)}` : '   studio show'}`; requestAnimationFrame(tick); };
  if (mode === 'kickball' || mode === 'kbstudio') return teamGame(mode === 'kbstudio', (g, m) => `${g.b.half ? 'bottom' : 'top'} of ${g.b.inn}, ${g.b.outs} out, ${g.b.count.join('-')}   score ${g.b.score.join('-')}   ends ${m.score.join('-')} in ${m.innings}`);
  if (mode === 'gridiron' || mode === 'gistudio') return teamGame(mode === 'gistudio', (g, m) => `Q${g.b.q} ${Math.max(0, quarterSecs(g.b.q) - g.clock).toFixed(0)}s left, ${g.b.down ? `down ${g.b.down} & ${g.b.togo} at ${g.b.yl}` : ''}   score ${g.b.score.join('-')}   ends ${m.score.join('-')}${m.periods > 4 ? ' (OT)' : ''}`);
  if (mode === 'dribblehoops' || mode === 'dhstudio') return teamGame(mode === 'dhstudio', (g, m) => `Q${g.b.q} ${Math.max(0, periodSecs(g.b.q) - g.clock).toFixed(0)}s left, shot clock ${Math.max(0, g.b.sc[0] + (g.b.sc[1] - g.b.sc[0]) * g.k).toFixed(0)}   score ${g.b.score.join('-')}   ends ${m.score.join('-')}${m.periods > 4 ? ' in overtime' : ''}`);
  if (mode === 'globall' || mode === 'glstudio') return teamGame(mode === 'glstudio', (g, m) => `clock ${(g.clock / 60).toFixed(1)} min   score ${g.b.score.join('-')}   ${m.end}, ${m.score.join('-')}${m.pens ? ` (${m.pens.join('-')} pens)` : ''}`);
  if (mode === 'ads') { readout.textContent = `${sec.toFixed(1)}s   spot ${Math.floor(sec / AD_EACH) % ADS} (${brandOfAd(Math.floor(sec / AD_EACH) % ADS)}), ${(sec % AD_EACH).toFixed(1)}s in`; requestAnimationFrame(tick); return; }
  if (mode === 'fit') { readout.textContent = `${fit.move}: ${fit.v < 0 ? 'sweeping' : fit.v.toFixed(2)}`; requestAnimationFrame(tick); return; }
  if (mode === 'bench') { readout.textContent = `${sec.toFixed(1)}s   ${bench.a} → ${bench.b} over ${bench.secs}s, eased, at 24 frames a second`; requestAnimationFrame(tick); return; }
  if (mode !== 'packing') { // (a show of segments: FastCar's, Beast Racing's)
    const beast = mode === 'beast' || mode === 'paddock', cardPart = mode === 'beast' ? bshow.parts[Math.max(0, cardAt(bshow, Math.min(sec, bshow.total - 1e-6)).seg.part)] : null, show = cardPart ? cardPart.show : beast ? bshow : fshow, at = cardPart ? sec - cardPart.t : sec;
    const f = mode === 'beast' ? cardAt(bshow, Math.min(sec, bshow.total - 1e-6)) : (beast ? brFrame : fcFrame)(show, at), shot = (mode === 'race' || (mode === 'beast' && f.seg.kind === 'race')) && at >= show.t0 ? shotAt(show, at - show.t0) : null, fin = cardPart ? show.r?.finish : null;
    readout.textContent = `${sec.toFixed(1)} / ${end.toFixed(1)}s   ${f.seg.kind} (${(f.k * 100).toFixed(0)}%)${shot ? `   camera ${shot.cam}${shot.car != null ? ` on car ${shot.car}` : ''}: ${shot.why}` : ''}${cardPart ? `   race ${cardPart.race + 1}: going ${GOINGS[show.r.day.going | 0]}, wind ${show.r.day.wind | 0}, ${show.r.day.furlongs}F` : ''}${fin ? `   official ${fin.official.slice(0, 3).map((i) => i + 1).join(' ')}${fin.photo ? ', photo' : ''}${fin.inquiry ? `, inquiry (${fin.inquiry.down ? 'taken down' : 'stands'})` : ''}` : ''}`;
    requestAnimationFrame(tick); return;
  }
  const f = frame(bc, sec), b = f.b;
  readout.textContent = `${sec.toFixed(1)} / ${bc.total.toFixed(1)}s   beat ${f.i} ${b.kind} (${(f.k * 100).toFixed(0)}%)   pose ${b.pose}   ref ${b.ref}   hype ${b.hype.toFixed(2)}\nround ${b.r + 1}  clock ${f.clock.toFixed(1)}  score ${b.score.join('–')}   ends: ${bc.match.end} to ${names[bc.match.winner]}`;
  for (const el of beats.querySelectorAll('.at')) el.classList.remove('at');
  const at = beats.children[f.i]; if (at) { at.classList.add('at'); if (playing) at.scrollIntoView({ block: 'nearest' }); }
  requestAnimationFrame(tick);
})(performance.now());
