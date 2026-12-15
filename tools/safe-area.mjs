// The broadcast's safe area (docs/SPORTS-TV.md, BC-23): plays every sport's broadcasts (live, replays, the post-game
// show, the studio shows, qualifying and the paddock) and lists every word drawn within SAFE_X of a side or SAFE_Y of the
// top or bottom, by where in the code it is drawn. Tickers (clipped to the safe area after they are drawn) and numbers
// painted in the scene (a shot clock on a basket, a saddle-cloth) show up too: they are not bars.
//   node tools/safe-area.mjs
import { screen, TV_W as SW, TV_H as SH, textWidth, SAFE_X, SAFE_Y } from '../js/ui/pix.js';
import * as HC from '../js/ui/channels/highlights.js';
const LAB = await import('../js/ui/channels/labgame.js'); // (a game from a seed, for the checks: tools/, tests/)
import { globallChannel, globallStudio } from '../js/ui/channels/globall.js';
import { kickballChannel, kickballStudio } from '../js/ui/channels/kickball.js';
import { dribblehoopsChannel, dribblehoopsStudio } from '../js/ui/channels/dribblehoops.js';
import { packingChannel, studioChannel } from '../js/ui/channels/packing.js';
import { fastcarChannel, qualiChannel } from '../js/ui/channels/fastcar.js';
import { beastChannel, paddockChannel } from '../js/ui/channels/beastrace.js';
import { qualiShow } from '../js/sport/fastcar-broadcast.js';
import { qualify } from '../js/sport/fastcar.js';
import { DRIVERS } from '../js/content/drivers.js';
import { paddockShow } from '../js/sport/beastrace-broadcast.js';
import * as BR from '../js/sport/beastrace.js';
const SX = Number(process.env.SX || SAFE_X), SY = Number(process.env.SY || SAFE_Y);
const hits = new Map();
function probe(scr) {
  const text = scr.text;
  scr.text = (str, x, y, c, sc = 1) => {
    const w = textWidth(String(str), sc), h = 5 * sc;
    if (String(str).trim() && (x < SX || x + w > SW - SX || y < SY || y + h > SH - SY) && x + w > 0 && x < SW && y + h > 0 && y < SH) {
      const st = new Error().stack.split('\n').slice(2, 4).map((l) => l.replace(/.*rollingparadise\//, '').replace(/\)$/, '')).join(' < ');
      const k = st.split(' < ')[0]; const e = hits.get(k) || { n: 0, ex: '', st, box: null }; e.n++; if (!e.ex) { e.ex = String(str).slice(0, 24); e.box = [x, y, w, h]; } hits.set(k, e);
    }
    return text(str, x, y, c, sc);
  };
  return scr;
}
const run = (name, ch, total, step = 0.5) => { const s = probe(screen(SW, SH)); for (let t = 0; t < total; t += step) { try { ch.draw(s, t, t); } catch (e) { console.log('throw', name, e.message); break; } } };
const mk = { globall: globallChannel, kickball: kickballChannel, dribblehoops: dribblehoopsChannel, packing: packingChannel, fastcar: fastcarChannel, beast: beastChannel };
for (const sp of ['packing', 'globall', 'kickball', 'dribblehoops', 'fastcar', 'beast']) {
  const rec = LAB.leagueRec(sp, 9), g = HC.readGame(rec, () => []);
  const live = HC.withCutaways({ ...mk[sp](g.show, rec.who), show: g.show }, sp, HC.namesOf(rec), rec);
  run(sp + ' live', live, Math.min(g.show.total, 900), sp === 'dribblehoops' ? 1.3 : 0.6);
  run(sp + ' replay', mk[sp](g.show, rec.who, { replay: true }), Math.min(g.show.total, 300), 1.1);
  const post = HC.postShow(rec, [], 7, g.show); if (post) run(sp + ' post', post, 260, 0.7);
}
run('glstudio', globallStudio(5), 300, 0.7); run('kbstudio', kickballStudio(5), 300, 0.7); run('dhstudio', dribblehoopsStudio(5), 300, 0.7); run('pkstudio', studioChannel(5), 300, 0.7);
{ const q = qualify(5, DRIVERS); const ch = qualiChannel(qualiShow(q, 5)); run('quali', ch, 300, 0.7); }
{ const { castsOf } = await import('../js/ui/channels/beastrace.js'); const M = BR.meet(5); try { run('paddock', paddockChannel(paddockShow(5, M), castsOf(M)), 400, 0.7); } catch (e) { console.log('paddock skip', e.message); } }
for (const [k, e] of [...hits].sort((a, b) => b[1].n - a[1].n)) console.log(String(e.n).padStart(5), k.padEnd(48), JSON.stringify(e.ex), e.box.join(','));
