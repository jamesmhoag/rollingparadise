// Stills off the Sports Book's TV, without a browser: draws moments of a broadcast (or any picture drawn on a
// ui/pix.js screen) and writes them as one PNG contact sheet, each frame scaled up, in the six tones.
//   node tools/tv-shots.mjs globall close out.png      every close-up of a Globall match (seed 7), a few frames each
//   node tools/tv-shots.mjs kickball roll out.png      Kickball's roll camera, and so on: the second word is a scene
//   node tools/tv-shots.mjs globall hl out.png         highlights as the studio show replays them
//   node tools/tv-shots.mjs model globall out.png      the athlete's model sheet: every view, and the poses
//   node tools/tv-shots.mjs dribblehoops ft out.png 7 8   free throws; `cams`: baskets shown again from the close cameras
//   node tools/tv-shots.mjs model hoopers out.png      DribbleHoops' own athletes: a five at their heights, then every move
//   node tools/tv-shots.mjs fastcar cams out.png paradise   FastCar: every static camera of a track, cars along its stretch (also: race, a race's shots)
//   node tools/tv-shots.mjs dribblehoops court out.png   DribbleHoops: a beat of each kind of play (close: its close cameras and replays)
//   node tools/tv-shots.mjs beast race out.png         Beast Racing: every segment and camera of a Derby (also: paddock, model)
//   node tools/tv-shots.mjs post kickball out.png 8   the Paradise Sports post-game show after a game (docs/HIGHLIGHTS.md): each part, twice
import fs from 'node:fs'; import zlib from 'node:zlib';
import { screen, PALETTE, TV_W, TV_H } from '../js/ui/pix.js';

const RGB = Object.values(PALETTE).map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const crc = (() => { const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); return (buf) => { let c = ~0; for (const b of buf) c = T[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; }; })();
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(body)); return Buffer.concat([len, body, c]); }
// frames: screens of one size; cols a row; z: how much each pixel is scaled up
export function sheet(frames, file, cols = 4, z = 3) {
  const fw = frames[0].w, fh = frames[0].h, gap = 4, rows = Math.ceil(frames.length / cols), w = cols * (fw * z + gap) + gap, h = rows * (fh * z + gap) + gap;
  const raw = Buffer.alloc((w * 3 + 1) * h, 24);
  for (let y = 0; y < h; y++) raw[y * (w * 3 + 1)] = 0;
  frames.forEach((f, n) => { const ox = gap + (n % cols) * (fw * z + gap), oy = gap + Math.floor(n / cols) * (fh * z + gap);
    for (let y = 0; y < fh * z; y++) for (let x = 0; x < fw * z; x++) { const c = RGB[f.px[Math.floor(y / z) * fw + Math.floor(x / z)]] || [255, 0, 255], i = (oy + y) * (w * 3 + 1) + 1 + (ox + x) * 3; raw[i] = c[0]; raw[i + 1] = c[1]; raw[i + 2] = c[2]; } });
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  return file;
}
const snapOf = (ch, sec) => { const s = screen(TV_W, TV_H); ch.draw(s, sec); return s; };

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const [sport = 'globall', what = 'close', out = 'shots.png', seedArg = '7', perArg = '4'] = process.argv.slice(2), seed = Number(seedArg), per = Number(perArg);
  const frames = [];
  if (sport === 'beast') { // Beast Racing: `race` a frame or two of every segment and shot of the card's first race (`race2` … the others); `paddock` the show before a bet; `card` each segment of a card of every race; `model` the steeds
    const B = await import('../js/sport/beastrace.js'), S = await import('../js/sport/beastrace-broadcast.js'), C = await import('../js/ui/channels/beastrace.js'), F = await import('../js/sport/fastcar-broadcast.js');
    const M = B.meet(seed), whos = C.castsOf(M), mOf = (race) => B.script((seed ^ Math.imul(race + 1, 0x632be5ab)) >>> 0, B.runnersOf(M.races[race]), M.races[race]);
    if (what === 'model') { const { steedSheet } = await import('../js/ui/steed-sheet.js'); frames.push(...steedSheet()); sheet(frames, out, 4, 2); }
    else if (what === 'paddock') { const sh = S.paddockShow(seed, M), ch = C.paddockChannel(sh, whos); for (const g of sh.segs.slice(0, Number(perArg) > 8 ? Number(perArg) : 16)) for (let n = 0; n < 2; n++) frames.push(snapOf(ch, g.t + ((n + 0.5) * g.dur) / 2)); sheet(frames, out, 4, 3); }
    else if (what === 'card') { const sh = S.cardShow(M.races.map((_, race) => ({ m: mOf(race), race, of: M.races.length })), seed), ch = C.cardChannel(sh, whos);
      for (const g of sh.segs) if (g.kind !== 'ad' && g.kind !== 'race') frames.push(snapOf(ch, g.t + g.dur * 0.5)); sheet(frames, out, 6, 2); }
    else { const race = Math.max(0, Number(what.replace('race', '') || 1) - 1), sh = S.raceShow(mOf(race), seed, { race, of: M.races.length }), ch = C.beastChannel(sh, whos[race]);
      for (const g of sh.segs) { if (g.kind === 'race') for (const x of sh.shots) for (let n = 0; n < 2; n++) frames.push(snapOf(ch, sh.t0 + x.t0 + ((n + 0.5) * (x.t1 - x.t0)) / 2)); else if (g.kind !== 'ad') for (let n = 0; n < 3; n++) frames.push(snapOf(ch, g.t + ((n + 0.5) * g.dur) / 3)); }
      sheet(frames, out, 6, 2); }
  }
  else if (sport === 'fastcar') { // FastCar: `cams` each static camera's picture, a line of cars through its stretch; `race` three frames of each kind of shot in a race
    const track = seedArg === '7' && isNaN(Number(perArg)) ? perArg : isNaN(Number(seedArg)) ? seedArg : 'paradise', sd = isNaN(Number(seedArg)) ? 7 : seed;
    const T = await import('../js/sport/track.js'), F = await import('../js/sport/fastcar.js'), S = await import('../js/sport/fastcar-broadcast.js'), C = await import('../js/ui/channels/fastcar.js'), { DRIVERS } = await import('../js/content/drivers.js');
    T.useTrack(track);
    if (what === 'cams') { for (const cam of T.CAMERAS) { if (cam.id === 'pits') continue; const [a, b] = cam.cover, len = T.wrap(b - a) || T.LAP;
        for (const u of cam.pan ? [0.15, 0.5, 0.85] : [0.5]) { const s = screen(TV_W, TV_H), cars = [...Array(8).keys()].map((i) => ({ i, dr: i, p: a + len * (cam.pan ? u : 0.5) + (3.5 - i) * (cam.pan ? 0.7 : len / 9), lane: 2 + ((i * 3) % Math.max(1, T.sectionAt(a + len / 2).width - 2)), st: 0, still: false }));
          C.scene(s, C.staticCam(cam.id, C.wp(cars[3].p + 0.6, T.laneLat(cars[3].lane), 0.05)), cars, 1, {}); s.text(cam.id.toUpperCase(), 2, 2, 0); frames.push(s); } }
      sheet(frames, out, 4, 3); }
    else { const q = F.qualify(sd, DRIVERS, track), show = S.raceShow(F.script(sd, null, track)), ch = C.fastcarChannel(show, q.grid), seen = new Map();
      for (const x of show.shots) { if (x.cam === 'ad' || x.cam === 'desk') continue; const k = x.from != null ? `replay:${x.cam}` : x.cam; if (seen.has(k)) continue; seen.set(k, 1); for (const u of [0.15, 0.5, 0.85]) frames.push(snapOf(ch, show.t0 + x.t0 + (x.t1 - x.t0) * u)); }
      sheet(frames, out, 6, 2); }
  }
  else if (sport === 'post') { // the post-game show: a game of `what` (seed), finished, with a Prize Packing match and a Beast Racing race on the day
    const H = await import('./post-show.mjs'), ch = await H.finished(what, seed), s0 = ch.total + 2.01; ch.draw(screen(TV_W, TV_H), s0);
    for (const g of ch.post.segs) if (g.kind !== 'ad') for (let n = 0; n < 2; n++) frames.push(snapOf(ch, s0 + g.t + (g.dur * (n + 0.5)) / 2));
    sheet(frames, out, 6, 2); }
  else if (sport === 'model' && what === 'hoopers') { const { hooperSheet } = await import('../js/ui/hooper-sheet.js'); frames.push(...hooperSheet(Number(seedArg) % 12)); sheet(frames, out, 4, 3); }
  else if (sport === 'model') { const { modelSheet } = await import('../js/ui/athlete-sheet.js'); frames.push(...modelSheet(what)); sheet(frames, out, Number(seedArg) || 2, 4); }
  else {
    let bc, ch, studio;
    if (sport === 'globall') { const G = await import('../js/sport/globall.js'), C = await import('../js/ui/channels/globall.js'); bc = G.broadcast(G.script(seed, [{ p: 0.6 }, { p: 0.4 }])); ch = C.globallChannel(bc, { clubs: [seed % 12, (seed + 5) % 12] }); studio = () => C.globallStudio(seed); }
    else if (sport === 'dribblehoops') { const G = await import('../js/sport/dribblehoops.js'), C = await import('../js/ui/channels/dribblehoops.js'); const teams = [seed % 12, (seed + 5) % 12]; bc = G.broadcast(G.script(seed, teams.map((team, i) => ({ p: i ? 0.4 : 0.6, team })))); ch = C.dribblehoopsChannel(bc, { teams }); studio = () => C.dribblehoopsStudio(seed); }
    else { const K = await import('../js/sport/kickball.js'), C = await import('../js/ui/channels/kickball.js'); const teams = [seed % 12, (seed + 5) % 12]; bc = K.broadcast(K.script(seed, teams.map((team, i) => ({ p: i ? 0.4 : 0.6, team })))); ch = C.kickballChannel(bc, { teams }); studio = () => C.kickballStudio(seed); }
    if (sport === 'dribblehoops' && what === 'ft') { // the first free throws: the walk to the line, each throw start to finish, and what comes after
      const n = bc.beats.findIndex((b) => b.kind === 'lineup'); for (const b of bc.beats.slice(n, n + 4)) for (let k = 0; k < per; k++) frames.push(snapOf(ch, b.t + ((k + 0.5) * b.dur) / per)); }
    else if (sport === 'dribblehoops' && what === 'basket') { // a basket from the shot to the throw-in: the ball through the net, the referee jogging to it, out behind the baseline, handed to the inbounder (DB-35); the replay left out so the court is seen
      const B = bc.beats, n = B.findIndex((b, i) => b.kind === 'shot' && b.e?.res === 'make' && b.e.kind !== 'dunk' && B[i + 1]?.kind === 'fetch'); for (const b of B.slice(n, n + 5)) for (let k = 0; k < per; k++) { const rp = b.rp; b.rp = null; frames.push(snapOf(ch, b.t + ((k + 0.5) * b.dur) / per)); b.rp = rp; } }
    else if (sport === 'dribblehoops' && what === 'jukes') { // DB-36 each kind of juke that worked, and the defender going the wrong way; a stop and a strip
      const seen = new Set(); for (const b of bc.beats) { const e = b.e; if (!e || b.kind !== 'face' || b.rp) continue; const key = e.res === 'dodge' ? `${e.jk}${e.big ? '!' : ''}` : e.res; if (!['dodge', 'stop', 'strip', 'by'].includes(e.res) || seen.has(key)) continue; seen.add(key); for (let k = 0; k < per; k++) frames.push(snapOf(ch, b.t + ((k + 0.5) * b.dur) / per)); } }
    else if (sport === 'dribblehoops' && what === 'shots') { // DB-32, DB-33 shots of each kind, made and missed, off the glass or not, through their flight
      const seen = new Set(); for (const b of bc.beats) { const e = b.e; if (!e || b.kind !== 'shot' || b.rp || !['make', 'miss', 'block'].includes(e.res)) continue; const key = `${e.kind}:${e.res}:${!!e.bank}`; if (seen.has(key)) continue; seen.add(key); for (let k = 0; k < per; k++) frames.push(snapOf(ch, b.t + (0.35 + (0.65 * (k + 0.5)) / per) * b.dur)); } }
    else if (sport === 'dribblehoops' && what === 'cams') { // baskets shown again: one from each of the first sixteen, through the replay
      const seen = new Set(); for (const b of bc.beats) { if (!b.rp || seen.has(b.rp.i) || seen.size >= 16) continue; seen.add(b.rp.i); for (let k = 0; k < per; k++) frames.push(snapOf(ch, b.rp.t0 + ((k + 0.5) * b.rp.dur) / per)); } }
    else if (what === 'hl') { const st = studio(); for (const g of st.segs.filter((x) => x.kind === 'hl').slice(0, 6)) for (let n = 0; n < per; n++) frames.push(snapOf(st, g.t + ((n + 0.5) * g.dur) / per)); }
    else { const seen = new Map();
      for (const b of bc.beats) { const key = what === 'close' ? (b.scene === 'close' || b.scene === 'final' || b.scene === 'kickoff' || b.scene === 'net' || b.scene === 'pens' || b.scene === 'dugout' ? `${b.scene}:${b.close || b.cam || ''}:${b.how || ''}` : b.scene === 'court' && (b.cam !== 'court' || b.rp) ? `${b.cam}:${b.kind}:${b.rp ? b.e?.kind || 'rp' : ''}` : null) : b.scene === what ? `${b.kind}:${b.e?.res || ''}:${b.phase || ''}` : null;
        if (!key || (seen.get(key) || 0) >= 1) continue; seen.set(key, 1); for (let n = 0; n < per; n++) frames.push(snapOf(ch, b.t + ((n + 0.5) * b.dur) / per)); } }
    sheet(frames.slice(0, 64), out, per, 3);
  }
  console.log(`${frames.length} frames → ${out}`);
}
