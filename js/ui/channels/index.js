// What each sport's set on the Sports Book's wall shows (docs/SPORTS-TV.md, docs/FASTCAR.md): before a bet, Prize
// Packing's, Globall's and Kickball's studio shows, FastCar's qualifying, the rest a test card; after it, the game, live
// from the bet.
import { packingChannel, testCard, studioChannel } from './packing.js';
import { fastcarChannel, qualiChannel } from './fastcar.js';
import { globallChannel, globallStudio } from './globall.js';
import { kickballChannel, kickballStudio } from './kickball.js';
import { broadcast } from '../../sport/packing.js';
import { raceShow, qualiShow } from '../../sport/fastcar-broadcast.js';
import { broadcast as glBroadcast, simulate as glSimulate } from '../../sport/globall.js';
import { broadcast as kbBroadcast, simulate as kbSimulate } from '../../sport/kickball.js';
import { fastcarQuali } from '../../run.js';

export function beforeBet(run, ev, sp) {
  if (ev.sport === 'packing') return studioChannel(((run.seed >>> 0) ^ Math.imul(ev.key + 7, 0x9e3779b1)) >>> 0);
  if (ev.sport === 'fastcar' && ev.qseed != null) return qualiChannel(qualiShow(fastcarQuali(ev), ev.qseed));
  if (ev.sport === 'globall') return globallStudio(((run.seed >>> 0) ^ Math.imul(ev.key + 11, 0x9e3779b1)) >>> 0);
  if (ev.sport === 'kickball') return kickballStudio(((run.seed >>> 0) ^ Math.imul(ev.key + 13, 0x9e3779b1)) >>> 0);
  return testCard(sp.name);
}
export function liveGame(ev, sp) {
  if (!ev.match) return testCard(sp.name);
  if (ev.sport === 'packing') return packingChannel(broadcast(ev.match), { names: ev.field.map((x) => x.name), animals: ev.field.map((x) => x.animal), records: ev.match.records, streaks: ev.match.streaks });
  if (ev.sport === 'fastcar') return fastcarChannel(raceShow(ev.match), ev.field.map((x) => x.driver));
  // (Globall's match is kept without its plays: its seed plays them again)
  if (ev.sport === 'globall') return globallChannel(glBroadcast({ ...ev.match, ev: glSimulate(ev.match.seed, ev.match.s).ev }), { clubs: ev.field.map((x) => x.club), records: ev.match.records, forms: ev.match.forms });
  if (ev.sport === 'kickball') return kickballChannel(kbBroadcast({ ...ev.match, ev: kbSimulate(ev.match.seed, ev.match.s, ev.match.teams).ev }), { teams: ev.match.teams, records: ev.match.records, forms: ev.match.forms }); // (kept without its rolls, as Globall's)
  return testCard(sp.name);
}
