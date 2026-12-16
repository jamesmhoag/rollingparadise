// A worker that plays the Book's games on another core (TV-18): it is posted { key, job }, plays the job
// (js/sport/work.js) and posts back { key, v }, or { key, error } if the job fails (the page then plays it itself).
import { runJob } from './work.js';
import '../ui/channels/derive.js'; // (each game's derivation made here: work.js played)

self.onmessage = ({ data: { key, job } }) => {
  let v; try { v = runJob(job); } catch (e) { self.postMessage({ key, error: String(e?.stack || e) }); return; }
  try { self.postMessage({ key, v }); } catch (e) { self.postMessage({ key, error: `not posted: ${e}` }); }
};
