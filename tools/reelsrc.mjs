// The fingerprint of the code the commercials are drawn by (TV-16): every module ui/channels/ads.js reaches, read as
// it stands. tools/reels.mjs writes it into assets/tv/reels.bin; the checks compare it with the code as it is now.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function reelsSource() {
  const seen = new Set(), todo = [path.join(ROOT, 'js/ui/channels/ads.js')];
  while (todo.length) {
    const f = todo.pop(); if (seen.has(f) || !fs.existsSync(f)) continue; seen.add(f);
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) todo.push(path.resolve(path.dirname(f), m[1]));
  }
  const files = [...seen].sort(), h = crypto.createHash('sha256');
  for (const f of files) h.update(path.relative(ROOT, f)).update('\0').update(fs.readFileSync(f)).update('\0');
  return { hash: h.digest('hex').slice(0, 16), files: files.map((f) => path.relative(ROOT, f)) };
}
