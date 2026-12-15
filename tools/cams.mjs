// node tools/cams.mjs [sport|all] [frames] [seeds] → every Sports Book game's broadcast checked for shots where what the
// picture is about can't be seen. A game from around the league is played and its whole broadcast drawn (the build-up,
// the game, the breaks, the replays, the end) at `frames` moments spread over it (300); in each, every player, runner,
// car and ball the channel notes it drew in the picture (pix.js note(), HL-12) is left out in turn and the picture drawn
// again: one that changes nothing in the picture was hidden. Each hidden one is sorted by what hid it:
//   blocked: something that is not a player (the scenery, a stand, the camera's own post, a graphic over a corner of
//     the picture, the lens): these are the shots to look at, listed by sport and shot (the segment, the scene or the
//     camera), worst first, with the moments (seed@second, and where in the picture: tv.html, tools/tv-shots.mjs);
//   behind a player: left out the player in front, it shows (a pile, a pack, a scrum: part of the game);
//   under the broadcast's graphics: drawn clean (scr.clean, the classics' picture: HL-14) it shows;
//   covered: a good share of the picture's players hidden at once (a wipe into a break, a card or a board over it).
// A ball hidden behind a player is part of the game too (GB-31, DB-8): balls are counted apart. FastCar's cars all
// round the lap from every camera: tools/fastcar-cams.mjs.
import { screen, TV_W as SW, TV_H as SH } from '../js/ui/pix.js';
import { showOf, channelOf } from '../js/ui/channels/highlights.js';
import { leagueRec } from '../js/ui/channels/labgame.js';
const SPORTS = ['packing', 'globall', 'kickball', 'dribblehoops', 'gridiron', 'fastcar', 'beast'];
const PIC = { packing: [8, 100], globall: [18, 110], kickball: [10, 84], dribblehoops: [12, 110], gridiron: [18, 110], fastcar: [10, 92], beast: [10, 104] }; // (each picture's room between its bars: highlights.js)
const [which = 'all', nS = '300', seedS = '1'] = process.argv.slice(2), N = +nS, SEEDS = Array.from({ length: +seedS }, (_, k) => 101 + k * 37);
// what the picture is at second t: the segment, and the scene or camera in it; and the car the shot is on, where it is
// on one (FastCar's director puts every shot on a car: the others in the picture may be anywhere on the lap, behind a
// stand across the infield, and are not what the shot is about)
function shotAt(show, t) {
  if (show.beats) { const b = show.beats.findLast((x) => x.t <= t) || show.beats[0]; return { label: [b.kind, b.scene, b.cam].filter((x) => x != null && x !== '').join('/') }; }
  const g = show.segs.findLast((x) => x.t <= t) || show.segs[0];
  if (g.kind === 'race' || g.kind === 'flag') { const rs = t - show.t0, s = show.shots?.findLast((x) => x.t0 <= rs); if (s) return { label: `${g.kind}/${s.cam}${s.from != null ? '/replay' : ''}`, on: s.cam === 'desk' || s.cam === 'blimp' ? -1 : s.car }; } // (the desk stands in front of the race on purpose; from the blimp a car is too small to draw, and is marked)
  return { label: g.kind };
}
const draw = (ch, t, hide = -1, clean = false) => { const s = screen(SW, SH); s.clean = clean; s.notes = []; s.hide = hide; try { ch.draw(s, t); } catch (e) { return { err: e.message, px: s.px, notes: s.notes }; } return { px: s.px, notes: s.notes }; };
const sum = { frames: 0, things: 0, blocked: 0, behind: 0, covered: 0, under: 0 };
for (const sport of which === 'all' ? SPORTS : which.split(',')) {
  const [y0, y1] = PIC[sport], shots = new Map(); let errs = 0;
  for (const seed of SEEDS) {
    const rec = leagueRec(sport, seed), show = showOf(rec), ch = channelOf(rec, show, null, { replay: false }), total = ch.total ?? show.total;
    for (let n = 0; n < N; n++) {
      const t = ((n + 0.5) / N) * total, base = draw(ch, t), { label, on } = shotAt(show, t); if (base.err) { errs++; continue; }
      const st = shots.get(label) || { frames: 0, things: 0, blocked: 0, behind: 0, covered: 0, under: 0, balls: 0, ballsHidden: 0, at: [], atU: [] }; shots.set(label, st); st.frames++; sum.frames++;
      const diff = (a, b) => { let d = 0; for (let i = 0; i < SW * SH; i++) if (a[i] !== b[i]) d++; return d; };
      const seen = base.notes.filter((q) => (q.kind === 'actor' || q.kind === 'ball') && (on == null || q.side === on) && q.x >= 1 && q.x <= SW - 2 && q.y >= y0 && q.y <= y1), hidden = [];
      for (const q of seen) { const d = diff(draw(ch, t, q.k).px, base.px); if (q.kind === 'ball') { st.balls++; if (d <= 1) st.ballsHidden++; continue; } st.things++; sum.things++; if (d <= 1) hidden.push(q); }
      const acts = seen.filter((q) => q.kind === 'actor'), left = [];
      for (const q of hidden) {
        // (behind a player: with the one in front left out, it is seen)
        const front = acts.filter((j) => j !== q && Math.abs(j.x - q.x) < 24 && Math.abs(j.y - q.y) < 24);
        if (front.length && diff(draw(ch, t, new Set(front.map((j) => j.k))).px, draw(ch, t, new Set([...front.map((j) => j.k), q.k])).px) > 1) { st.behind++; sum.behind++; continue; } // (all of those round it left out at once: a runner behind two others)
        // (under the broadcast's graphics: drawn clean, without them, it is seen)
        const c0 = draw(ch, t, -1, true); if (!c0.err && diff(draw(ch, t, q.k, true).px, c0.px) > 1) { st.under++; sum.under++; if (st.atU.length < 4) st.atU.push(`${seed}@${t.toFixed(1)}s (${Math.round(q.x)},${Math.round(q.y)})`); continue; }
        left.push(q);
      }
      // (a good share of the picture's players gone at once: a wipe into a break, or a card over the picture; or the
      // stinger into or out of a replay sweeping over it, which says so: station.js)
      if ((left.length && base.notes.some((q) => q.kind === 'cover')) || (left.length >= 2 && left.length >= acts.length * 0.2)) { st.covered += left.length; sum.covered += left.length; continue; }
      for (const q of left) { st.blocked++; sum.blocked++; if (st.at.length < 6) st.at.push(`${seed}@${t.toFixed(1)}s (${Math.round(q.x)},${Math.round(q.y)})`); }
    }
  }
  const rows = [...shots.entries()].sort((a, b) => b[1].blocked / Math.max(1, b[1].things) - a[1].blocked / Math.max(1, a[1].things)), tot = (k) => rows.reduce((s2, [, v]) => s2 + v[k], 0);
  console.log(`\n${sport}: ${tot('frames')} pictures, ${tot('things')} players/cars/runners in them: ${tot('blocked')} blocked (${((100 * tot('blocked')) / Math.max(1, tot('things'))).toFixed(1)}%), ${tot('behind')} behind a player, ${tot('under')} under the broadcast's graphics, ${tot('covered')} covered; balls hidden ${tot('ballsHidden')}/${tot('balls')}${errs ? `; ${errs} pictures failed to draw` : ''}`);
  for (const [label, v] of rows) if (v.blocked) console.log(`  ${label.padEnd(26)} ${String(v.blocked).padStart(4)}/${String(v.things).padEnd(5)} blocked   ${v.at.join('  ')}`);
  for (const [label, v] of rows) if (v.under) console.log(`  ${label.padEnd(26)} ${String(v.under).padStart(4)}/${String(v.things).padEnd(5)} under graphics   ${v.atU.join('  ')}`);
}
console.log(`\nall: ${sum.frames} pictures, ${sum.things} players/cars/runners: ${sum.blocked} blocked, ${sum.behind} behind a player, ${sum.under} under the broadcast's graphics, ${sum.covered} covered`);
