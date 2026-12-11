// GC-5 the three leagues abroad (docs/GLOBALL.md Stage 13): three countries made up for the game, sixteen clubs each,
// beside the home league's sixteen (content/clubs.js). Each country has its own league name, its own way with a club's
// name (the place and the nickname, in its own order), its own run of player names, and its own lean in kit and
// formation. The clubs are made here from the country's lists, the same every time: a name, a three-letter code, a
// kit, a formation and a plan, a mascot (one of the House's marks), a squad of eleven and a bench of five, each player
// one of the twelve animals with his PAST (content/glskills.js).
import { ANIMALS } from './packers.js';
import { KIT_PATTERNS } from './kits.js';

// each country: its name, its league's, its clubs (place, nickname), how its clubs are named ('place nick' or 'nick
// place'), and its players' names (syllables: a name is two of them, capitalised)
export const COUNTRIES = [
  { id: 'home', name: 'Paradise', league: 'Paradise League' }, // (the home league: content/clubs.js)
  { id: 'vell', name: 'Vellmark', league: 'Vellmark Premier', order: 'place nick',
    places: ['Ostrand', 'Kelby', 'Varnholm', 'Dunsk', 'Halvik', 'Brenna', 'Tolmar', 'Skarvik', 'Eldrum', 'Fjarby', 'Gausta', 'Ringved', 'Molde', 'Ulfsund', 'Norrvik', 'Aasen'],
    nicks: ['Ravens', 'Anchors', 'Pikes', 'Frost', 'Lanterns', 'Oarsmen', 'Elks', 'Harpoons', 'Gales', 'Herons', 'Stags', 'Tides', 'Bears', 'Wolves', 'Pines', 'Smiths'],
    syl: ['al', 'bjo', 'dag', 'ek', 'fin', 'gun', 'hal', 'ing', 'jor', 'kal', 'lar', 'mag', 'nor', 'olf', 'rik', 'sten', 'tor', 'ulv', 'vid', 'ber', 'sen', 'dal', 'gard', 'lund'],
    shirts: ['light', 'dark'], forms: ['4-4-2', '4-3-3', '5-3-2', '4-2-4'] },
  { id: 'cora', name: 'Corazón', league: 'Liga Corazón', order: 'nick place',
    places: ['Valdera', 'San Telmo', 'Montaral', 'Puerto Ciro', 'Alcazán', 'Rioseco', 'Las Palmas', 'Toranza', 'Mirabel', 'Cuenca Alta', 'Solana', 'Bravío', 'Estrella', 'Navarra', 'Tierra Roja', 'Ocampo'],
    nicks: ['Atlético', 'Deportivo', 'Real', 'Unión', 'Racing', 'Sporting', 'Club', 'Juventud', 'Estudiantes', 'Independiente', 'Ferro', 'Huracán', 'Defensores', 'Tigres', 'Leones', 'Halcones'],
    syl: ['al', 'ba', 'ca', 'do', 'es', 'fe', 'ga', 'lo', 'ma', 'ni', 'pa', 'ra', 'so', 'te', 'va', 'ri', 'nez', 'ro', 'go', 'mi', 'tu', 'zal', 'dez', 'llo'],
    shirts: ['light', 'dark'], forms: ['4-3-3', '3-5-2', '4-4-2', '3-4-3'] },
  { id: 'tess', name: 'Tessaly', league: 'Tessaly Serie', order: 'place nick',
    places: ['Aurenza', 'Belmonte', 'Castrovia', 'Dorsalo', 'Fiorana', 'Galvetti', 'Lucerna', 'Marenzo', 'Novarra', 'Ostiglia', 'Pescina', 'Ravenna Alta', 'Saluzzo', 'Tirrano', 'Varese Nuova', 'Zenobia'],
    nicks: ['Calcio', 'Lupi', 'Aquile', 'Grifoni', 'Stelle', 'Torri', 'Leoni', 'Delfini', 'Corsari', 'Vespe', 'Falchi', 'Orsi', 'Toro', 'Gigli', 'Fulmini', 'Ponti'],
    syl: ['al', 'be', 'ci', 'do', 'fa', 'gi', 'lu', 'ma', 'ne', 'pa', 'ro', 'sa', 'ti', 'va', 'zo', 'nel', 'ret', 'lin', 'cco', 'tto', 'ri', 'no', 'lla', 'ssi'],
    shirts: ['dark', 'light'], forms: ['3-5-2', '5-3-2', '4-3-3', '5-2-3', '3-3-4'] },
];
const frac = (n) => { const x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const NUMS = [1, 2, 4, 5, 3, 7, 6, 8, 11, 9, 10], BENCH = ['GK', 'DF', 'MF', 'MF', 'FW'], BENCH_NUMS = [12, 14, 16, 19, 22];
// a squad's places in a formation, in order: the goalkeeper, the defenders, the midfielders, the forwards
export const posOf = (formation, i) => { const [d, m] = formation.split('-').map(Number); return i === 0 ? 'GK' : i <= d ? 'DF' : i <= d + m ? 'MF' : 'FW'; };
const MASCOTS = ['ace', 'cards', 'chip', 'clover', 'crown', 'dice', 'double', 'eye', 'ghost', 'hilo', 'horseshoe', 'joker', 'marker', 'mask', 'pips', 'pool', 'rake', 'seven', 'shark', 'slot', 'stack', 'tophat', 'vault', 'boxcars', 'snakeeyes'];
// a code: the first three letters of its place, or of its place and nickname, never one already taken
function codeOf(place, nick, taken) {
  const a = place.replace(/[^A-Za-zÀ-ÿ]/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase(), b = nick.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  for (const c of [a.slice(0, 3), a.slice(0, 2) + b[0], a[0] + b.slice(0, 2), a[0] + a[2] + a[3], a[0] + b[0] + b[1]]) if (c.length === 3 && !taken.has(c)) { taken.add(c); return c; }
  for (let n = 0; ; n++) { const c = a.slice(0, 2) + String.fromCharCode(65 + (n % 26)); if (!taken.has(c)) { taken.add(c); return c; } }
}
// the forty-eight clubs abroad, each { name, code, formation, kit, form, squad, mascot, league (1 … 3) }, every name and
// code its own beside the home clubs' (taken: the codes and the player names in use)
export function abroadClubs(takenCodes, takenNames) {
  const out = [];
  COUNTRIES.slice(1).forEach((C, k) => {
    const lg = k + 1;
    C.places.forEach((place, j) => {
      const nick = C.nicks[j], name = C.order === 'nick place' ? `${nick} ${place}` : `${place} ${nick}`, formation = C.forms[Math.floor(frac(lg * 97 + j) * C.forms.length)];
      const pname = (n) => { for (let t = 0; ; t++) { const a = C.syl[Math.floor(frac(lg * 1009 + j * 61 + n * 7 + t * 131) * C.syl.length)], b = C.syl[Math.floor(frac(lg * 2003 + j * 37 + n * 11 + t * 173) * C.syl.length)], s = cap(a + b).slice(0, 10); if (a !== b && /^([aeiou]|[^aeiou][aeiou])/.test(a) && !/(.)\1\1/.test(a + b) && !takenNames.has(s) && s.length >= 3) { takenNames.add(s); return s; } } };
      const squad = [...NUMS.map((num, i) => ({ name: pname(i), num, animal: ANIMALS[Math.floor(frac(lg * 13 + j * 17 + i * 5) * ANIMALS.length)], pos: posOf(formation, i) })),
        ...BENCH.map((pos, b) => ({ name: pname(11 + b), num: BENCH_NUMS[b], animal: ANIMALS[Math.floor(frac(lg * 19 + j * 23 + b * 3 + 70) * ANIMALS.length)], pos }))];
      out.push({ name, code: codeOf(place, nick, takenCodes), formation, kit: { shirt: C.shirts[j % 2], pattern: KIT_PATTERNS[Math.floor(frac(lg * 31 + j) * KIT_PATTERNS.length)] }, w: 0, l: 0, gf: 0, ga: 0, form: 0, squad, mascot: `th.${MASCOTS[(lg * 7 + j * 3) % MASCOTS.length]}`, league: lg });
    });
  });
  return out;
}
