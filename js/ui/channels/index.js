// What each sport's set on the Sports Book's wall shows (docs/SPORTS-TV.md, docs/FASTCAR.md): before a bet, Prize
// Packing's, Globall's and Kickball's studio shows, FastCar's qualifying, the rest a test card; after it, the game, live
// from the bet. DribbleHoops (docs/DRIBBLEHOOPS.md) has its studio show and its match too. Beast Racing (docs/BEASTRACE.md): the paddock show before a bet, the race after it.
import { packingChannel, testCard, studioChannel } from './packing.js';
import { fastcarChannel, qualiChannel } from './fastcar.js';
import { globallChannel, globallStudio } from './globall.js';
import { kickballChannel, kickballStudio } from './kickball.js';
import { dribblehoopsChannel, dribblehoopsStudio } from './dribblehoops.js';
import { broadcast } from '../../sport/packing.js';
import { raceShow, qualiShow } from '../../sport/fastcar-broadcast.js';
import { broadcast as glBroadcast, simulate as glSimulate } from '../../sport/globall.js';
import { broadcast as kbBroadcast, simulate as kbSimulate } from '../../sport/kickball.js';
import { broadcast as dhBroadcast, simulate as dhSimulate } from '../../sport/dribblehoops.js';
import { beastChannel, paddockChannel } from './beastrace.js';
import { raceShow as brShow, paddockShow } from '../../sport/beastrace-broadcast.js';
import { fastcarQuali, beastWho } from '../../run.js';

// A studio show is built once for its event and kept while that event is the sport's (one a sport): coming back to
// the Book, or the wall being laid out again, tunes the set to the show it had rather than playing a dozen matches over.
const STUDIOS = new Map();
function studio(sport, seed, make) { const had = STUDIOS.get(sport); if (had?.seed === seed) return had.ch; const ch = make(seed); STUDIOS.set(sport, { seed, ch }); return ch; }
export function beforeBet(run, ev, sp) {
  const seedOf = (n) => ((run.seed >>> 0) ^ Math.imul(ev.key + n, 0x9e3779b1)) >>> 0;
  if (ev.sport === 'packing') return studio('packing', seedOf(7), studioChannel);
  if (ev.sport === 'fastcar' && ev.qseed != null) return qualiChannel(qualiShow(fastcarQuali(ev), ev.qseed));
  if (ev.sport === 'globall') return studio('globall', seedOf(11), globallStudio);
  if (ev.sport === 'kickball') return studio('kickball', seedOf(13), kickballStudio);
  if (ev.sport === 'dribblehoops') return studio('dribblehoops', seedOf(17), dribblehoopsStudio);
  if (ev.sport === 'beast' && ev.card) return studio('beast', ev.bseed, () => paddockChannel(paddockShow(ev.bseed, ev.card), beastWho(ev)));
  return testCard(sp.name);
}
export function liveGame(ev, sp) {
  if (!ev.match) return testCard(sp.name);
  if (ev.sport === 'packing') return packingChannel(broadcast(ev.match), { names: ev.field.map((x) => x.name), animals: ev.field.map((x) => x.animal), records: ev.match.records, streaks: ev.match.streaks });
  if (ev.sport === 'fastcar') return fastcarChannel(raceShow(ev.match), ev.field.map((x) => x.driver));
  // (Globall's match is kept without its plays: its seed plays them again)
  if (ev.sport === 'globall') return globallChannel(glBroadcast({ ...ev.match, ev: glSimulate(ev.match.seed, ev.match.s, ev.match.formations).ev }), { clubs: ev.field.map((x) => x.club), records: ev.match.records, forms: ev.match.forms });
  // (a team game is kept without its plays, as Globall's: its seed plays them again)
  const again = (simulate) => ({ ...ev.match, ev: simulate(ev.match.seed, ev.match.s, ev.match.teams).ev }), sides = () => ({ teams: ev.match.teams, records: ev.match.records, forms: ev.match.forms });
  if (ev.sport === 'kickball') return kickballChannel(kbBroadcast(again(kbSimulate)), sides());
  if (ev.sport === 'dribblehoops') return dribblehoopsChannel(dhBroadcast(again(dhSimulate)), sides());
  if (ev.sport === 'beast') return beastChannel(brShow(ev.match), beastWho(ev));
  return testCard(sp.name);
}
