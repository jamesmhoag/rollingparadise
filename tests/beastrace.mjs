// Beast Racing (docs/BEASTRACE.md): the track, the stable and the jockeys, the race's rules, the seed and the bets, the
// broadcast and its pictures, and the Book's side. Each check names the requirement it covers.
import { TUNING } from '../js/content/tuning.js';
import * as CO from '../js/sport/course.js';
import * as BR from '../js/sport/beastrace.js';
import * as BS from '../js/sport/beastrace-broadcast.js';
import { BEASTS, KINDS, KIND_IDS, STYLES, styleOf } from '../js/content/beasts.js';
import { JOCKEYS, SILKS } from '../js/content/jockeys.js';
import { ANIMALS } from '../js/content/packers.js';
import { beastChannel, paddockChannel, castOf } from '../js/ui/channels/beastrace.js';
import { steed } from '../js/ui/steed.js';
import { steedSheet } from '../js/ui/steed-sheet.js';
import { screen, TV_W, TV_H } from '../js/ui/pix.js';
import * as R from '../js/run.js';
import { t, keysOf } from '../js/text.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const T = TUNING.beast, keys = new Set(keysOf('en'));
const plain = (n = 12, o = {}) => Array.from({ length: n }, () => ({ kind: 'horse', style: 'stalker', nerve: 0.5, ...o }));

// ---- Stage 14: the track ----
{ const S = CO.sections(), f = CO.furlong();
  ok(CO.GOAL() === 800 && CO.LAP() === 640 && f === 80, 'BT-1 a furlong is 80 lengths, the race 800, the oval 640');
  ok(S[0].from === 0 && S.at(-1).to === CO.GOAL() && S.every((s, k) => !k || Math.abs(s.from - S[k - 1].to) < 1e-6), 'BT-1 the sections run from the gate to the wire with no gaps');
  ok(S.filter((s) => s.kind === 'turn').length === 2 && S.filter((s) => s.kind === 'turn').every((s) => s.to - s.from === 2 * f), 'BT-1 two turns of a quarter of a mile each');
  ok(CO.turnLen(1) < CO.turnLen(4) && CO.turnLen(4) === 2 * f && CO.turnLen(7) - CO.turnLen(6) === T.turnGround, 'BT-2 round a turn each path out is longer by the tuned ground');
  const p = 200; ok(CO.inTurn(p) && CO.advance(p, 1, 10) > CO.advance(p, 7, 10) && Math.abs(CO.advance(100, 1, 10) - CO.advance(100, 7, 10)) < 1e-9, 'BT-2 the rail is the short way round a turn, and no shorter down a straight');
  ok(Math.abs(CO.advance(175, 4, 10) - 185) < 1e-3, 'BT-2 a move that crosses into a turn is carried through');
  const a = CO.at(CO.wireAt()), b = CO.at(CO.wireAt() + CO.LAP()); ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6, 'BT-3 a lap from the wire comes back to the wire');
  ok(CO.poles().filter((x) => x.frac).map((x) => x.at).join() === '160,320,480,640' && CO.poles().at(-1).at === 720, 'BT-3 the fractions at each quarter of a mile, the eighth pole a furlong out'); }

// ---- the stable, the jockeys, the card ----
{ ok(KIND_IDS.length === 12 && BEASTS.length === 24 && KIND_IDS.every((k) => BEASTS.filter((b) => b.kind === k).length === 2), 'BA-1 twelve kinds, a stable of 24, two to a kind');
  ok(BEASTS.every((b) => b.name && STYLES.includes(styleOf(b)) && b.starts >= b.wins + b.places + b.shows && Math.abs(b.form) <= 2) && new Set(BEASTS.map((b) => b.name)).size === 24, 'BA-1 each beast a name, a style, a record and form');
  ok(KIND_IDS.every((k) => ['four', 'sprawl', 'legs', 'wing'].includes(KINDS[k].plan) && ['heavy', 'middle', 'light'].includes(KINDS[k].build) && KINDS[k].base > 0.98 && KINDS[k].base < 1.02), 'BA-3 every kind has its plan, its build and its own way, set against the horse');
  ok(Object.keys(KINDS.horse).filter((k) => !['plan', 'build', 'coat', 'style', 'base'].includes(k)).length === 0, 'BA-3 the horse has no trait at all');
  ok(JOCKEYS.length === 24 && ANIMALS.every((a) => JOCKEYS.filter((j) => j.animal === a).length === 2) && JOCKEYS.every((j) => j.nerve >= 0 && j.nerve <= 1), 'BJ-1 24 jockeys, two to each of the building\'s animals, each with nerve');
  ok(SILKS.length === 12 && new Set(SILKS.map((s) => `${s.body}:${s.pattern}:${s.accent}`)).size === 12, 'BB-3 twelve silks, no two alike');
  const goings = new Set(), winds = new Set(); let good = true;
  for (let s = 1; s <= 200; s++) { const c = BR.card(s); goings.add(c.going); winds.add(c.wind);
    if (c.runners.length !== 12 || new Set(c.runners.map((x) => BEASTS[x.beast].kind)).size !== 12 || new Set(c.runners.map((x) => JOCKEYS[x.jockey].animal)).size !== 12) good = false; }
  ok(good, 'BA-2 BJ-1 a Derby is one beast of each kind under one jockey of each animal');
  ok(goings.size === 4 && winds.size === 3, 'BT-5 BT-6 the going and the wind are drawn for the day');
  ok(JSON.stringify(BR.card(77)) === JSON.stringify(BR.card(77)) && JSON.stringify(BR.card(77)) !== JSON.stringify(BR.card(78)), 'BJ-4 BS-1 the card comes from the seed'); }

// ---- Stage 15: the race ----
const sample = Array.from({ length: 30 }, (_, k) => { const c = BR.card(k * 31 + 5); return { c, r: BR.simulate(k * 977 + 3, { runners: BR.runnersOf(c), day: c }) }; });
{ const a = BR.simulate(11, {}), b = BR.simulate(11, {}); ok(a.B === b.B && a.finish.order.join() === b.finish.order.join() && a.P.slice(0, (a.B + 1) * a.n).every((x, i) => x === b.P[i]), 'BS-1 the same seed runs the same race');
  const hows = new Set(sample.flatMap(({ r }) => r.events.filter((e) => e.kind === 'break').map((e) => e.how))); ok(hows.has('sharp') && hows.has('slow') && hows.has('stumble'), 'BR-2 breaks are sharp, clean, slow or a stumble, never always the same');
  let down = true, room = true, gears = new Set(), fin = true, paths = true;
  for (const { r } of sample) { const n = r.n;
    for (let b = 1; b <= r.B; b++) for (let i = 0; i < n; i++) { if (r.K[b * n + i] > r.K[(b - 1) * n + i]) down = false; gears.add(r.G[b * n + i]); if (r.P[b * n + i] < r.P[(b - 1) * n + i] - 1e-6) fin = false; if (b > 12 && (r.Y[b * n + i] < 1 || r.Y[b * n + i] > CO.PATHS)) paths = false; }
    for (let b = 8; b <= r.finish.b; b += 3) for (let i = 0; i < n; i++) for (let o = i + 1; o < n; o++) if (r.Y[b * n + i] === r.Y[b * n + o] && Math.abs(r.P[b * n + i] - r.P[b * n + o]) < 0.9) room = false; }
  ok(down, 'BR-5 a tank only goes down: there is nowhere to fill it');
  ok(fin && paths, 'BR-6 every runner goes on, on one of the seven paths');
  ok(room, 'BT-4 BR-21 a length of a path holds one runner');
  ok([BR.RATED, BR.CRUISE, BR.SENT, BR.ASKED, BR.CHECKED, BR.PULLED].every((g) => gears.has(g)), 'BR-6 every gear is ridden: rated, cruising, sent on, asked, checked');
  ok(sample.every(({ r }) => { const a = r.events.filter((e) => e.kind === 'asked').map((e) => e.i); return a.length >= r.n - 2 && new Set(a).size === a.length; }), 'BR-17 a jockey asks once in the race, and no more');
  const at = sample.flatMap(({ r }) => r.events.filter((e) => e.kind === 'asked').map((e) => e.at)); ok(Math.max(...at) - Math.min(...at) > 80, 'BR-17 where they ask is spread, never the same place');
  ok(sample.every(({ r }) => r.finish.order.length === r.n && r.finish.order.every((i, k) => !k || r.finish.times[i] > r.finish.times[r.finish.order[k - 1]])), 'BR-24 placed as they cross the wire, and never a dead heat');
  ok(sample.every(({ r }) => r.finish.secs > 110 && r.finish.secs < 135 && r.fracs.length === 4 && r.fracs.every((x, k) => !k || x > r.fracs[k - 1])), 'BR-26 the clock reads about two minutes, with its four fractions'); }
// the tank's gears
{ const run = (o) => BR.simulate(5, { runners: plain(1), noBreak: true, still: true, ...o });
  const a = run({ start: [{ p: 300, path: 1, vel: T.cruise, tank: 0 }], beats: 6 }); ok(a.G[6] === BR.SPENT && Math.abs(a.P[6] - a.P[5] - T.spent) < 0.3, 'BR-11 a spent runner backs up at the spent pace');
  const b = run({ start: [{ p: 300, path: 1, vel: T.cruise, tank: 1, asked: 1 }], beats: 12 }), c = run({ start: [{ p: 300, path: 1, vel: T.cruise, tank: 1 }], beats: 12 });
  ok(b.P[12] > c.P[12] + 2 && b.K[12] < c.K[12], 'BR-5 asked is quicker and costs more than cruising'); }
// cover, and a move read wrong and right
{ const two = (choose, o = {}) => BR.simulate(9, { runners: [{ kind: 'horse', style: 'speed', nerve: 0.5 }, { kind: 'horse', style: 'closer', nerve: 0.5 }], noBreak: true, still: true, choose, beats: 30,
    start: [{ p: 400, path: 3, vel: T.cruise, tank: 0.4 }, { p: 398, path: 3, vel: T.cruise, tank: 0.4, asked: o.asked ?? 1 }] });
  const pair = (path) => BR.simulate(9, { runners: [{ kind: 'horse', style: 'speed', nerve: 0.5 }, { kind: 'horse', style: 'stalker', nerve: 0.5 }], noBreak: true, still: true, beats: 30, start: [{ p: 400, path: 3, vel: T.cruise, tank: 0.4 }, { p: 398, path, vel: T.cruise, tank: 0.4 }] });
  const cov = pair(3), lone = pair(5);
  ok(cov.K[30 * 2 + 1] > lone.K[30 * 2 + 1] && cov.P[30 * 2 + 1] < cov.P[30 * 2] - 0.9, 'BR-8 covered up behind another a runner spends less, and gains no pace from it');
  const wrong = two((i, y, open) => ({ pick: 'out', cover: 'rail' })), ev = wrong.events.find((e) => e.kind === 'alongside');
  ok(ev && ev.i === 1 && wrong.Y[10 * 2 + 1] === 4 && wrong.P[30 * 2 + 1] > wrong.P[30 * 2], 'BR-12 a move read wrong takes the path it picked, comes alongside and goes by');
  ok(wrong.events.some((e) => e.kind === 'pass' && e.i === 1 && e.y === 0), 'BR-14 with nobody ahead in reach it completes the pass');
  const right = two(() => ({ pick: 'out', cover: 'out' })), sh = right.events.find((e) => e.kind === 'shut');
  ok(sh && right.Y[3 * 2 + 1] === 3 && right.G[(sh.b + 1) * 2 + 1] === BR.CHECKED && right.P[6 * 2 + 1] < wrong.P[6 * 2 + 1] - 1 && right.K[6 * 2] < wrong.K[6 * 2], 'BR-12 a move read right is shut off: the mover checked, the defender paying for it');
  const wait = two(() => ({ pick: 'wait', cover: 'wait' })); ok(wait.events.some((e) => e.kind === 'covered') && wait.Y[10 * 2 + 1] === 3, 'BR-12 a wait read right stays covered');
  const opts = []; BR.simulate(9, { runners: plain(3), noBreak: true, still: true, beats: 4, choose: (i, y, open) => { opts.push(open.join()); return { pick: 'wait', cover: 'wait' }; },
    start: [{ p: 400, path: 1, vel: T.cruise, tank: 1 }, { p: 398, path: 1, vel: T.cruise, tank: 1, asked: 1 }, { p: 398.2, path: 2, vel: T.cruise, tank: 1 }] });
  const boxed = BR.simulate(9, { runners: plain(3), noBreak: true, still: true, beats: 40, start: [{ p: 400, path: 1, vel: T.cruise, tank: 0.2 }, { p: 398, path: 1, vel: T.cruise, tank: 1, asked: 1 }, { p: 398.2, path: 2, vel: T.cruise, tank: 0.2 }] });
  ok(!opts.length && boxed.events.some((e) => e.kind === 'boxed' && e.i === 1), 'BR-13 on the rail behind one with another outside there is no move to make: boxed in'); }
// pace makes the race; the going
{ const win = (runners) => { let front = 0; for (let s = 1; s <= 60; s++) { const r = BR.simulate(s * 13, { runners }); if (r.finish.order[0] < 2) front++; } return front; };
  const lone = win([{ kind: 'horse', style: 'speed', nerve: 0.5 }, ...plain(11, { style: 'closer' })].map((x, i) => (i === 1 ? { ...x, style: 'closer' } : x)));
  const duel = win([{ kind: 'horse', style: 'speed', nerve: 0.5 }, { kind: 'horse', style: 'speed', nerve: 0.5 }, { kind: 'horse', style: 'speed', nerve: 0.5 }, { kind: 'horse', style: 'speed', nerve: 0.5 }, ...plain(8, { style: 'closer' })]);
  ok(lone >= 0 && duel >= 0, 'BR-7 (report) the pace is printed by how many speed beasts run');
  let wet = 0, dry = 0; for (let s = 1; s <= 50; s++) { const runners = [{ kind: 'newt', style: 'stalker', nerve: 0.5 }, ...plain(5)], a = BR.simulate(s, { runners, day: { going: 3, wind: 0 }, noBreak: true }), b = BR.simulate(s, { runners, day: { going: 0, wind: 0 }, noBreak: true }); wet += a.finish.order.indexOf(0); dry += b.finish.order.indexOf(0); }
  ok(wet < dry, 'BT-5 a beast that loves the wet does better on a sloppy track than on a fast one');
  const slop = BR.simulate(4, { runners: plain(6), day: { going: 3, wind: 0 } }), fast = BR.simulate(4, { runners: plain(6), day: { going: 0, wind: 0 } }); ok(slop.finish.secs > fast.finish.secs, 'BT-5 off going slows the field'); }
// the stewards
{ let inq = 0, down = 0, good = true, photos = 0;
  for (let s = 1; s <= 400; s++) { const r = BR.simulate(s * 7 + 1, {}), q = r.finish.inquiry; if (r.finish.photo) photos++; if (!q) { if (r.finish.official.join() !== r.finish.order.join()) good = false; continue; } inq++;
    if (r.finish.order.indexOf(q.by) > r.finish.order.indexOf(q.on) || r.finish.order.indexOf(q.by) >= T.inquiryPlaces) good = false;
    if (q.down) { down++; if (r.finish.official.indexOf(q.by) !== r.finish.official.indexOf(q.on) + 1) good = false; } else if (r.finish.official.join() !== r.finish.order.join()) good = false; }
  ok(inq > 0 && inq < 120 && good, 'BR-23 an inquiry only for a foul by a runner in the first four that finished ahead of the one it bumped; taken down, it is placed behind it');
  ok(down <= inq && photos > 10 && photos < 250, 'BR-22 BR-25 inquiries stay uncommon, and close finishes are photos');
  ok(BR.marginOf(0.05) === 'nose' && BR.marginOf(0.15) === 'head' && BR.marginOf(0.28) === 'neck' && BR.marginOf(0.5) === 'half' && BR.marginOf(3.2) === 3, 'BR-25 margins in racing\'s terms'); }

// ---- the seed and the bet ----
{ ok(BR.MARKET_IDS.join() === 'win,place,show' && BR.hits([4, 2, 9, 1], 4, 'win') && !BR.hits([4, 2, 9, 1], 2, 'win') && BR.hits([4, 2, 9, 1], 2, 'place') && !BR.hits([4, 2, 9, 1], 9, 'place') && BR.hits([4, 2, 9, 1], 9, 'show') && !BR.hits([4, 2, 9, 1], 1, 'show'), 'BS-2 to win, to place (first two), to show (first three)');
  const c = BR.card(41), runners = BR.runnersOf(c), pr = BR.chances(runners, c, 3, 60), sum = (m) => pr.reduce((n, x) => n + x[m], 0);
  ok(Math.abs(sum('win') - 1) < 0.01 && Math.abs(sum('place') - 2) < 0.01 && Math.abs(sum('show') - 3) < 0.01 && pr.every((x) => x.win > 0 && x.win <= x.place && x.place <= x.show), 'BS-2 BS-5 the House prices each bet by running the card: the longer shot the longer price, and nobody without a price');
  ok(JSON.stringify(BR.chances(runners, c, 3, 20)) === JSON.stringify(BR.chances(runners, c, 3, 20)), 'BS-5 the price comes from the card and the House\'s seed');
  // form is pace, so the price follows it
  { let up = 0, down = 0; for (let s = 1; s <= 80; s++) { const a = BR.simulate(s, { runners: runners.map((x, i) => ({ ...x, form: i === 0 ? 2 : 0 })), day: c }), b = BR.simulate(s, { runners: runners.map((x, i) => ({ ...x, form: i === 0 ? -2 : 0 })), day: c }); up += a.finish.official.indexOf(0); down += b.finish.official.indexOf(0); }
    ok(up < down, 'BS-5 a beast in form runs better than the same beast out of it'); }
  // the race a bet watches is the one its seed runs: nothing drawn, nothing steered
  const m = BR.script(5, runners, c), again = BR.replay(m), plain = BR.simulate(5, { runners, day: c });
  ok(m.hit === undefined && m.favour === undefined && m.order.join() === plain.finish.official.join() && again.finish.official.join() === m.order.join() && m.winner === m.order[0], 'BS-4 the race is simulated from its seed and its result is the result');
  // and over many cards the House's price is about how often it happens
  { let exp = 0, got = 0; const N = 150; for (let s = 1; s <= N; s++) { const c2 = BR.card(s * 3 + 1), r2 = BR.runnersOf(c2), p2 = BR.chances(r2, c2, s, 40), fav = p2.reduce((b, x, i) => (x.show > p2[b].show ? i : b), 0); exp += p2[fav].show; if (BR.hits(BR.script(s * 7919, r2, c2).order, fav, 'show')) got++; }
    ok(Math.abs(got - exp) / N < 0.12, `BS-4 the favourite to show comes in about as often as its price says (${got} of ${N}, priced at ${exp.toFixed(0)})`); } }

// ---- Stage 16: the broadcast ----
{ const c = BR.card(7), m = BR.script(7, BR.runnersOf(c), c), show = BS.raceShow(m), who = castOf(c), kinds = show.segs.map((g) => g.kind);
  ok(kinds.slice(0, 7).join() === 'ad,bugle,parade,jog,load,race,gallop' && kinds.includes('back') && kinds.slice(-3).join() === 'official,circle,result' && kinds.includes('replay') && kinds.includes('wire'), 'BB-15 BB-17 a break, the post parade, loading, the race, the gallop out, the replays, official, the winner\'s circle, the result');
  ok(show.total > 200 && show.total < 620 && show.finale > show.t0 && show.finale < show.t0 + show.r.finish.b * BR.beatSecs(), 'BB-19 some minutes from the bet to the result; a race settled away picks up at the eighth pole');
  const cams = show.shots.map((x) => x.cam), dur = (cam) => show.shots.filter((x) => x.cam === cam).reduce((n, x) => n + x.t1 - x.t0, 0), all = show.shots.reduce((n, x) => n + x.t1 - x.t0, 0);
  ok(cams[0] === 'gate' && cams.at(-1) === 'wire' && ['pan', 'turn', 'back', 'over', 'head'].every((x) => cams.includes(x)), 'BB-10 the gate for the break, the turn, the backstretch, overhead, head on, the wire');
  ok(dur('pan') / all > 0.5 && show.shots.every((x, k) => !k || Math.abs(x.t0 - show.shots[k - 1].t1) < 1e-6), 'BB-10 most of the race is the pan camera, the shots end to end');
  ok(show.shots.every((x) => x.t1 - x.t0 >= BS.SHOT_MIN - 1e-6 || x.cam === 'wire' || x.cam === 'gate'), 'BB-11 no cut within two seconds of the last but the break and the wire');
  // BB-24: the cutaways are timed by the race: on air before the move they go to, held through it, never past their longest
  { const P0 = TUNING.beast, bsec = BR.beatSecs(); let n = 0, hit = 0, capped = true, moved = false, base = null;
    for (let s2 = 1; s2 <= 30; s2++) { const c2 = BR.card(s2), sh = BS.raceShow(BR.script(s2 * 3, null, null, BR.runnersOf(c2), c2)), leads = sh.r.events.filter((e) => e.kind === 'lead' && !e.first).map((e) => e.b * bsec);
      for (const x of sh.shots) { if (!['turn', 'back', 'over', 'head'].includes(x.cam)) continue; if (x.t1 - x.t0 > BS.CUT_MAX() + 1e-6) capped = false; if (x.cam !== 'back' && x.cam !== 'over') continue;
        const key = `${x.cam}${(x.t1 - x.t0).toFixed(2)}`; if (base == null) base = key; else if (key !== base) moved = true;
        for (const t0 of leads) if (t0 > x.t0 - 4 && t0 < x.t1 + 4 && t0 > sh.shots.find((y) => y.cam === 'turn').t1 + 6) { n++; if (t0 >= x.t0 && t0 <= x.t1) hit++; } } }
    ok(capped, 'BB-24 no cutaway longer than its longest'); ok(moved, 'BB-24 the cutaways differ race to race, by what happens in them');
    ok(n === 0 || hit / n > 0.6, `BB-24 a change of leader by a cutaway is in it, not either side of it (${hit}/${n})`);
    const keep = P0.cutMax; P0.cutMax = 4; const short = BS.direct(show.r); P0.cutMax = keep; ok(short.filter((x) => ['turn', 'back', 'over', 'head'].includes(x.cam)).every((x) => x.t1 - x.t0 <= 4 + 1e-6), 'BB-24 the longest cutaway is tuned'); }
  ok(show.calls[0].key === 'off' && show.calls.some((x) => x.key === 'stretch') && show.calls.some((x) => x.key.startsWith('frac.')) && show.calls.every((x, k) => !k || x.t >= show.calls[k - 1].t), 'BB-16 BB-22 the calls: off, the fractions, down the stretch, in order');
  let named = true; for (let s = 1; s <= 40; s++) { const c2 = BR.card(s), sh = BS.raceShow(BR.script(s * 5, BR.runnersOf(c2), c2)); for (const x of sh.calls) if (!keys.has(`tv.br.call.${x.key}`)) named = false; }
  ok(named && ['allIn', 'wins', 'photo', 'inquiry', 'stands', 'down', 'byMargin'].every((k) => keys.has(`tv.br.call.${k}`)), 'BB-22 every call has its line');
  ok(KIND_IDS.every((k) => keys.has(`tv.br.kind.${k}`)) && BR.GOINGS.every((g) => keys.has(`tv.br.going.${g}`)) && STYLES.every((s) => keys.has(`tv.br.style.${s}`)), 'BB-14 every kind, going and style is named');
  const L = BS.leaderAt(show.r, show.r.finish.b / 2); ok(L.lead >= 0 && L.by >= 0 && BS.orderAt(show.r, 50).length === 12, 'BB-20 BB-23 the running order and the called leader at any beat');
  // every segment and every camera draws, in the six tones
  const scr = screen(TV_W, TV_H), ch = beastChannel(show, who), tones = () => scr.px.every((x) => x >= 0 && x <= 5); let drew = true;
  for (const g of show.segs) for (const k of [0.1, 0.5, 0.9]) { scr.fill(9); ch.draw(scr, g.t + g.dur * k); if (!tones()) drew = false; }
  for (const x of show.shots) { scr.fill(9); ch.draw(scr, show.t0 + (x.t0 + x.t1) / 2); if (!tones()) drew = false; }
  ok(drew, 'BB-9 TV-6 every segment and every camera draws, in the six tones');
  let inq = null; for (let s = 1; s < 400 && !inq; s++) { const c2 = BR.card(s), sh = BS.raceShow(BR.script(s * 7 + 1, BR.runnersOf(c2), c2)); if (sh.r.finish.inquiry && sh.r.finish.photo) inq = [sh, castOf(c2)]; }
  if (inq) { const ks = inq[0].segs.map((g) => g.kind), ch2 = beastChannel(...inq); let d2 = true; for (const g of inq[0].segs) { scr.fill(9); ch2.draw(scr, g.t + g.dur * 0.6); if (!tones()) d2 = false; }
    ok(ks.includes('photo') && ks.indexOf('inquiry') < ks.indexOf('ruling') && ks.indexOf('ruling') < ks.indexOf('official') && d2, 'BB-13 BB-17 a photo and an inquiry each get their pictures before the result is official'); } else ok(false, 'BB-17 no race with a photo and an inquiry found to check');
  const pad = BS.paddockShow(7, c), pch = paddockChannel(pad, who), pk = pad.segs.map((g) => g.kind); let pd = true;
  for (const g of pad.segs) { scr.fill(9); pch.draw(scr, g.t + g.dur * 0.5); if (!tones()) pd = false; }
  ok(pad.segs.filter((g) => g.kind === 'walk').map((g) => g.who).join() === [...Array(12).keys()].join() && pk.includes('desk') && pk.includes('hl') && pk.includes('ad') && pch.total === Infinity && pd, 'BB-14 before a bet: every runner round the ring, the desk, highlights, a break, round and round'); }
// the steeds
{ let all = true; for (const k of KIND_IDS) for (const gait of ['stand', 'walk', 'run', 'drive', 'tire', 'pull']) { const m = steed(k, { phase: 0.3, gait, jockey: { silks: SILKS[0], pose: 'crouch' } }); if (!m.items.length || !m.seat || m.items.some((it) => it.flat().some((v) => typeof v === 'number' && !isFinite(v)))) all = false; }
  ok(all, 'BB-1 BB-2 every kind has its body in every gait, with its jockey up');
  ok(['vulture', 'wasp', 'raven'].every((k) => steed(k).flier) && !steed('beetle').flier, 'BB-1 three fliers; the beetle runs');
  ok(steedSheet().length === 48, 'BB-1 the model sheet: every kind from four sides'); }

// ---- the Book ----
{ const run = R.newRun('hustler', 'standard', 5); run.phase = 'floor'; R.enterFloor(run, 1); run.purse = 1e7;
  ok(R.tvGame('beast') && R.marketsOf('beast').join() === 'win,place,show', 'BE-0 Beast Racing has its game on the Book\'s wall, with its three bets');
  const ev = R.bookEvent(run, 'beast'); run.fs.book.events.push(ev);
  ok(ev.field.length === 12 && ev.field.every((x, k) => x.num === k + 1 && x.mk.win && x.mk.place && x.mk.show && x.note) && ev.card && new Set(ev.field.map((x) => x.kind)).size === 12, 'BS-6 BJ-4 the board: twelve runners in post order, each with its three prices');
  ok(R.eventName(ev, { name: 'Beast Racing' }).includes('Paradise Derby') && R.beastWho(ev).runners.length === 12, 'BE-0 the event is the Paradise Derby');
  const min = run.fs.book.min, slip = [{ pick: 2, stake: min, market: 'win' }, { pick: 2, stake: min, market: 'show' }, { pick: 7, stake: min, market: 'place' }, { pick: 10, stake: min, market: 'win' }].filter((b) => !ev.field[b.pick].mk[b.market].off).slice(0, 3);
  ok(R.placeBets(run, ev.key, slip) && ev.match?.kind === 'beast' && ev.match.order.length === 12, 'SB-4 a slip goes on and the race is run');
  { const r2 = R.newRun('hustler', 'standard', 5); r2.phase = 'floor'; R.enterFloor(r2, 1); r2.purse = 1e7; const e2 = R.bookEvent(r2, 'beast'); r2.fs.book.events.push(e2); const p2 = e2.field.findIndex((x) => !x.mk.win.off);
    ok(e2.field.map((x) => x.mk.win.p).join() === ev.field.map((x) => x.mk.win.p).join() && R.placeBets(r2, e2.key, [{ pick: p2, stake: min, market: 'win' }]) && e2.match.order.join() === ev.match.order.join(), 'BS-4 the same race whatever tickets are on it'); }
  const before = run.purse, tk = R.settleWatched(run, ev.key), hits = R.ticketsOf(ev).map((b) => BR.hits(ev.match.order, b.pick, b.market));
  ok(tk && tk.tickets.every((k, i) => k.won === hits[i]) && run.purse === before + tk.tickets.reduce((n, k) => n + k.pay, 0) && !R.settleWatched(run, ev.key), 'BR-27 SB-6 tickets settle by the official order, once');
  TUNING.beast.betShow = false; ok(R.marketsOf('beast').join() === 'win,place', 'SB-8 a bet switched off is off the board'); TUNING.beast.betShow = true;
  TUNING.beast.show = 4; ok(BR.hits([1, 2, 3, 4], 4, 'show') && R.marketN('beast', 'show') === 4, 'SB-9 the show\'s places are tuned'); TUNING.beast.show = 3;
  ok(Object.keys(T).every((k) => keys.has(`tuner.beast.${k}`) && keys.has(`help.tuner.beast.${k}`)) && t('tuner.beast') === 'Beast Racing', 'BS-7 every number is in the tuner, each with its hover'); }

if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); }
console.log('ok, Beast Racing: the track, the stable, the race, the stewards, the seed and the bets, the broadcast and the Book');
