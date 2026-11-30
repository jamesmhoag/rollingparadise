// What each sport's set on the Sports Book's wall shows (docs/SPORTS-TV.md, docs/FASTCAR.md): before a bet, Prize
// Packing's studio show, Fastcar 500's qualifying, the rest a test card; after it, the game, live from the bet.
import { packingChannel, testCard, studioChannel } from './packing.js';
import { fastcarChannel, qualiChannel } from './fastcar.js';
import { broadcast } from '../../sport/packing.js';
import { raceShow, qualiShow } from '../../sport/fastcar-broadcast.js';
import { fastcarQuali } from '../../run.js';

export function beforeBet(run, ev, sp) {
  if (ev.sport === 'packing') return studioChannel(((run.seed >>> 0) ^ Math.imul(ev.key + 7, 0x9e3779b1)) >>> 0);
  if (ev.sport === 'fastcar' && ev.qseed != null) return qualiChannel(qualiShow(fastcarQuali(ev), ev.qseed));
  return testCard(sp.name);
}
export function liveGame(ev, sp) {
  if (!ev.match) return testCard(sp.name);
  if (ev.sport === 'packing') return packingChannel(broadcast(ev.match), { names: ev.field.map((x) => x.name), animals: ev.field.map((x) => x.animal), records: ev.match.records, streaks: ev.match.streaks });
  if (ev.sport === 'fastcar') return fastcarChannel(raceShow(ev.match), ev.field.map((x) => x.driver));
  return testCard(sp.name);
}
