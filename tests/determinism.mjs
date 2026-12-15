// The tests give the same answer every time, on any machine (docs/TESTING.md). A test that draws from Math.random,
// waits on a timer, or holds the code to a number of milliseconds passes or fails by luck and by how busy the machine
// is: fixed while nobody is looking, it gets loosened until it means nothing. So no file in tests/ may:
//   · use Math.random (ids are counted; anything random comes from a seed, util.js RNG);
//   · wait on setTimeout or setInterval (wait on the promise itself, or setImmediate for settled promises);
//   · read a picture's pixels (`.px`): a test reads what a frame is drawn from (tests/frames.mjs: the shot and where
//     everyone is, as the channel notes them), never the picture (TS-11); how something looks is a Lab check. The one
//     exception says so on its line, "pixels are the data" (TV-16: the commercials' file is itself frames);
//   · check a time: Date.now / performance.now only on a line that says the timing is printed, "not a check", or that
//     it reads the game's own clock (a match's start, which the game sets from Date.now), hours from any edge.
// And no requirement is held to a band of averages over simulated games: rates go to the sport's report (tools/reports).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url)), bad = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.mjs') && !['determinism.mjs', 'all.mjs', 'frames.mjs'].includes(x)) /* (all.mjs is the runner: it times the files and stops a hung one) */) {
  fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, ''), at = `tests/${f}:${i + 1}`;
    if (/Math\.random\s*\(/.test(code)) bad.push(`${at} uses Math.random`);
    if (/\bset(Timeout|Interval)\s*\(/.test(code)) bad.push(`${at} waits on a timer`);
    if (/\.px\b(?!\s*[:=]\s*\{)/.test(code) && !/pixels are the data/.test(line) && !/worst\.px|\{ px:/.test(code)) bad.push(`${at} reads a picture's pixels (compare frame data, tests/frames.mjs; how it looks is a Lab check)`);
    if (/\b(Date\.now|performance\.now)\s*\(/.test(code) && !/not a check|the game's own clock/.test(line) && !/globalThis\.performance/.test(line)) bad.push(`${at} reads the clock (print timings with "not a check", never assert them)`);
  });
}
for (const b of bad) console.log('FAIL', b);
if (bad.length) process.exit(1);
console.log('ok, no test depends on chance or the clock, or reads a picture\'s pixels');
