// TV-16 the commercials' frames (assets/tv/reels.bin) are the commercials as they are now. The game plays every spot and
// promo from that file and never draws them, so a commercial changed without the file made again would air as it was.
// This fails until it is made again: npm run reels (tools/reels.mjs, about ten minutes, needs Playwright's Chromium).
// Run on the content the game ships with, as the file is made (tests/all.mjs).
import fs from 'fs';
import { gunzipSync } from 'zlib';
import { unpackFile } from '../js/ui/channels/adreel.js';
import { reelsSource, reelsChanged } from '../tools/reelsrc.mjs';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const file = unpackFile(new Uint8Array(gunzipSync(fs.readFileSync(new URL('../assets/tv/reels.bin', import.meta.url)))));
ok(file.reels.length >= 8 && file.reels.every((r) => r.at.length === r.frames + 1 && r.bytes.length > 0), 'assets/tv/reels.bin does not read as the commercials drawn ahead');
const changed = reelsChanged(file.src, await reelsSource());
ok(!changed.length, `the commercials have changed since assets/tv/reels.bin was made; run npm run reels and commit the file:\n    ${changed.join('\n    ')}`);
if (fails.length) { for (const f of fails) console.log('FAIL', f); process.exit(1); }
console.log(`ok, the commercials' frames: ${file.reels.length} drawn ahead, as the commercials are now${file.live.length ? ` (${file.live.length} drawn live: ${file.live.join(', ')})` : ''}`);
process.exit(0);
