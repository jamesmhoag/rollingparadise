// The league server's window (docs/LEAGUE-SERVER.md): which season new players start in (live), and the seasons that
// keep each game's playing (live and the one after). A season behind the window keeps its schedule and results only.
//
//   node tools/league/window.mjs <data folder> [live season]
//
// Without a live season it reports the window as it stands. With one, it sets it and deletes the playing of every
// season before it. Playing the season after live is the runner's job (tools/league/gridiron.mjs).
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [DIR, LIVE] = process.argv.slice(2);
if (!DIR) { console.error('usage: node tools/league/window.mjs <data folder> [live season]'); process.exit(2); }
const file = join(DIR, 'league.json'), league = JSON.parse(readFileSync(file, 'utf8'));
if (LIVE != null) {
  league.live = Number(LIVE);
  for (const s of league.seasons) if (s.n < league.live) { const g = join(DIR, 'seasons', String(s.n), 'games'); if (existsSync(g)) rmSync(g, { recursive: true }); s.broadcasts = false; } else s.broadcasts = true;
  writeFileSync(file, JSON.stringify(league, null, 1));
}
const ahead = league.seasons.filter((s) => s.n > (league.live ?? 0)).length;
console.log(JSON.stringify({ live: league.live ?? null, played: league.seasons.map((s) => s.n), broadcasts: league.seasons.filter((s) => s.broadcasts !== false).map((s) => s.n), ahead, needsAhead: ahead < 1 }));
