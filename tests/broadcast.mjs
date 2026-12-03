// Broadcast polish (docs/BROADCAST-POLISH.md): cameras that hold (Stage C).
import * as G from '../js/sport/globall.js';
import * as D from '../js/sport/dribblehoops.js';
import * as GI from '../js/sport/gridiron.js';
import { globallChannel } from '../js/ui/channels/globall.js';
import { dribblehoopsChannel } from '../js/ui/channels/dribblehoops.js';
import { gridironChannel } from '../js/ui/channels/gridiron.js';
import { followTrack, liveliness } from '../js/ui/follow.js';

let failed = 0;
const ok = (c, m) => { if (!c) { failed++; console.log(`FAIL ${m}`); } };

// CC-1, CC-2 the follow itself: still inside the dead zone, one eased move to a new place, a cut to somewhere else jumps
{ const play = (t) => (t < 5 ? 50 + 6 * Math.sin(t * 3) : t < 8 ? 50 + (t - 5) * 10 : t < 9 ? null : 10), aim = followTrack(play, 0, 12, { dead: 8, vmax: 20, acc: 25, jump: 15 });
  ok([0.5, 1.5, 2.5, 3.5, 4.5].every((t) => Math.abs(aim(t) - 50) < 1e-6), 'CC-1 a ball worked to and fro inside the dead zone moves the camera not at all');
  const steps = []; for (let t = 5; t < 8.5; t += 0.1) steps.push(aim(t + 0.1) - aim(t));
  ok(steps.every((d) => d >= -1e-9) && Math.max(...steps) <= 2.0 + 1e-6, 'CC-2 a run one way: the camera moves one way only, never faster than it may');
  ok(Math.abs(aim(9.6) - 10) < 1e-6, 'CC-2 back after a cut: on the play at once, not swept across to it'); }

// CC-3 the main cameras are calm: few direction changes a minute, and the ball kept in the shot
{ const bc = G.broadcast(G.simulate(3)), ch = globallChannel(bc, { clubs: [0, 1] }), l = liveliness(ch.aimAt, ch.playAt, 0, bc.total);
  let far = 0, n = 0; for (let t = 0; t < bc.total; t += 0.2) { const p = ch.playAt(t); if (p == null) continue; n++; if (Math.abs(Math.max(24, Math.min(76, p)) - ch.aimAt(t)) > 22) far++; }
  ok(l.reversals < 7 && far === 0, `CC-3 Globall's stadium camera: ${l.reversals.toFixed(1)} direction changes a minute (under 7), the ball never out of the shot (${far})`); }
{ const bc = D.broadcast(D.simulate(5)), ch = dribblehoopsChannel(bc, { teams: [0, 1] }), l = liveliness(ch.courtAim, ch.playX, 0, bc.total);
  ok(l.reversals < 8, `CC-3 DribbleHoops' court camera: ${l.reversals.toFixed(1)} direction changes a minute (under 8)`); }
{ const bc = GI.broadcast(GI.simulate(7)), ch = gridironChannel(bc, { teams: [0, 1] }), px = (t) => ch.ballNow(t)?.[0] ?? null, l = liveliness(ch.aimX, px, 0, bc.total);
  ok(l.reversals < 14, `CC-3 Grid Iron's main camera: ${l.reversals.toFixed(1)} direction changes a minute (under 14)`); }

if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('ok, broadcast: cameras that hold');
