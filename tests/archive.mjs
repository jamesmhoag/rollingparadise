// The archive (js/archive.js): every key the history files keep is history, and the run, the profile and the
// settings are not. (The archive itself, IndexedDB, is checked in a browser: tools have no IndexedDB, and there
// archive() is localStorage, as before.)
import { readFileSync } from 'node:fs';
import { isHistory, archive, archiveOpen } from '../js/archive.js';

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.error('✗', m); } };
const FILES = ['js/run.js', 'js/sport/gridsave.js', 'js/sport/gridstaff.js', 'js/sport/highlights.js'];
const LOCAL = ['rollingparadise.meta.v1', 'rollingparadise.run.v1'];
const keys = new Set(FILES.flatMap((f) => [...readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').matchAll(/['`]((?:rollingparadise|rp)\.[a-z.${}_-]+\.v\d)['`]/gi)].map((m) => m[1].replace('${sport}', 'gridiron'))));
ok(keys.size >= 12, `the history files' keys are found (${keys.size})`);
for (const k of keys) if (!LOCAL.includes(k)) ok(isHistory(k), `${k} is kept in the archive`);
for (const k of [...LOCAL, 'rollingparadise.band', 'rollingparadise.sfx', 'rollingparadise.calendar.v1', 'rollingparadise.athletes.v1', 'rollingparadise.build.draft.v1']) ok(!isHistory(k), `${k} stays in localStorage`);
ok(!archiveOpen() && archive() === (globalThis.localStorage || null), 'with no page, the archive is localStorage, as before');
if (fail) process.exit(1);
console.log(`ok, archive: ${keys.size} keys, history to IndexedDB, the run and the profile local`);
