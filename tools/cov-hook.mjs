// Loaded first into each test's process by a full run (node --import, tests/all.mjs): which functions of the game's code
// ran, only whether each did (not how often, so the code runs at nearly its own speed), written as the process ends to
// RP_COV_DIR for tools/impact.mjs's map (TS-13).
import { Session } from 'node:inspector';
import { writeFileSync, mkdirSync } from 'node:fs';
import { threadId } from 'node:worker_threads';
const dir = process.env.RP_COV_DIR;
if (dir) {
  const s = new Session(); s.connect();
  s.post('Profiler.enable'); s.post('Profiler.startPreciseCoverage', { callCount: false, detailed: false });
  let done = false; const write = () => { if (done) return; done = true;
    s.post('Profiler.takePreciseCoverage', (err, r) => { if (err || !r) return; mkdirSync(dir, { recursive: true });
      writeFileSync(`${dir}/cov-${process.pid}-${threadId}.json`, JSON.stringify({ result: r.result.filter((x) => x.url.startsWith('file://') && !x.url.includes('/node_modules/')) })); }); };
  process.on('exit', write);
}
