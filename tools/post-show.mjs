// A finished game on a made-up Book, for looking at the Paradise Sports post-game show without the game
// (tools/tv-shots.mjs post <sport> out.png <seed>). finished(sport, seed) → the set's channel, live then the show.
import * as P from '../js/sport/packing.js';
import * as G from '../js/sport/globall.js';
import * as KB from '../js/sport/kickball.js';
import * as DH from '../js/sport/dribblehoops.js';
import * as FC from '../js/sport/fastcar.js';
import * as BR from '../js/sport/beastrace.js';
import { DRIVERS } from '../js/content/drivers.js';
import { PACKERS } from '../js/content/packers.js';
import { BEASTS } from '../js/content/beasts.js';
import { liveGame } from '../js/ui/channels/index.js';

const two = () => [0, 1].map((i) => ({ name: `side ${i}`, p: 0.5, team: i, club: i }));
const lean = (sport, m) => { const { ev: _plays, ...rest } = m; return { kind: sport, ...rest }; };
const EVS = {
  packing: (s) => { const f = [PACKERS[0], PACKERS[3]].map((x) => ({ ...x, p: 0.5 })); return { field: f, match: { ...P.script(s, f), records: [[1, 2], [3, 4]], streaks: [0, 0] } }; },
  globall: (s) => { const f = two(); return { field: f, match: lean('globall', G.script(s, f)) }; },
  kickball: (s) => { const f = two(); return { field: f, match: lean('kickball', KB.script(s, f)) }; },
  dribblehoops: (s) => { const f = two(); return { field: f, match: lean('dribblehoops', DH.script(s, f, true)) }; },
  fastcar: (s) => ({ field: DRIVERS.map((d, i) => ({ name: d.name, driver: i, p: 1 / DRIVERS.length })), match: { kind: 'fastcar', ...FC.script(s, DRIVERS.map((d) => d.aggr)) } }),
  beast: (s) => { const c = BR.card(s), field = c.runners.map((r, k) => ({ name: BEASTS[r.beast].name, kind: BEASTS[r.beast].kind, beast: r.beast, num: k + 1, jockey: r.jockey, record: [0, 0, 0, 0], form: 0, mk: { win: { label: '2-1', p: 0.1 }, place: { label: '1-1' }, show: { label: '1-2' } } }));
    return { field, card: c, match: { kind: 'beast', ...BR.script(s, BR.runnersOf(c), { going: c.going, wind: c.wind }) } }; },
};
export const evOf = (sport, seed, key) => ({ sport, key, done: true, ...EVS[sport](seed) });
export async function finished(sport, seed = 7) {
  const ev = evOf(sport, seed, 1), day = ['packing', 'beast'].filter((x) => x !== sport).map((x, i) => evOf(x, seed + 11 + i, 10 + i));
  return liveGame(ev, { name: sport }, { fs: { book: { events: [ev, ...day] } } });
}
