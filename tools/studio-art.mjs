// GT-6n the studios' symbols at 512: checks a studio's set, draws it as the game draws it (sharp at 512, 128, 48 and
// 24, and as the TV's pixels), and writes every set into the game's files.
//   node tools/studio-art.mjs check   assets/studio-work/b1/PAR/varsity        → what breaks the assignment's rules
//   node tools/studio-art.mjs preview assets/studio-work/b1/PAR/varsity [out.png]  → a sheet of the five as the game draws them
//   node tools/studio-art.mjs raw     some.svg [out.png]                         → any SVG (an ideas sheet) as a picture
//   node tools/studio-art.mjs build                                              → assets/studioart/b<n>/<CLUB>.json, index.json
// A set's folder: set.json ({ studio, club, batch, subject, town, letters: { theme, subject, dual }, palette: { p, s, a,
// w?, k?, e? }, about: { action, head, theme, subject, dual }, pick?: why the studio chose the subject or the town }), the five
// marks (action.svg, head.svg, theme.svg, subject.svg, dual.svg), style.svg (the studio's style sheet for this
// problem, first), ideas.svg (the broad pass) and notes.md (the review and the iteration). The rules (docs/STUDIO-BRIEFS.md): viewBox 0 0 512 512; <path> only, absolute, no groups, transforms,
// strokes, gradients, text or images; every fill one of the palette's; data-cut="1" cuts through what is under it;
// everything at least 16 inside the edge.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { createRequire } from 'node:module';
import { parsePath, bounds } from '../js/content/vector.js';
import { KINDS, BOX, MARGIN, INKS, studioArtSpec, artId } from '../js/content/studioart.js';
import { logoSvg, logoMask, partColour, lightOf } from '../js/content/gridlogos.js';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..'), WORK = join(ROOT, 'assets/studio-work'), OUT = join(ROOT, 'assets/studioart');
const hex = (c) => String(c || '').trim().toLowerCase();
const attr = (tag, a) => { const m = new RegExp(`\\s${a}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag); return m ? (m[2] ?? m[3]) : null; };

// one mark's SVG → { parts: [[d, ink] …], b } and its problems
export function readMark(src, palette) {
  const bad = [], parts = [], inkOf = Object.fromEntries(Object.entries(palette || {}).map(([k, v]) => [hex(v), k]));
  const body = src.replace(/<\?xml[^>]*>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<title>[\s\S]*?<\/title>/gi, '').replace(/<desc>[\s\S]*?<\/desc>/gi, '');
  const svg = /<svg\b[^>]*>/i.exec(body); if (!svg) return { bad: ['no <svg>'] };
  const vb = (attr(svg[0], 'viewBox') || '').trim().split(/[\s,]+/).map(Number); if (vb.join(' ') !== `0 0 ${BOX} ${BOX}`) bad.push(`viewBox must be "0 0 ${BOX} ${BOX}" (is "${vb.join(' ')}")`);
  for (const m of body.matchAll(/<\s*([a-zA-Z][\w:-]*)/g)) { const t = m[1].toLowerCase(); if (t !== 'svg' && t !== 'path') bad.push(`<${t}> not allowed (paths only)`); }
  for (const m of body.matchAll(/<path\b[^>]*>/gi)) { const tag = m[0];
    for (const a of ['transform', 'stroke', 'style', 'class', 'opacity', 'fill-opacity', 'filter', 'mask', 'clip-path']) if (attr(tag, a) != null) bad.push(`path has ${a}= (not allowed)`);
    const d = attr(tag, 'd'); if (!d) { bad.push('path with no d'); continue; }
    const cut = attr(tag, 'data-cut') === '1', f = hex(attr(tag, 'fill')), ink = cut ? 'x' : inkOf[f];
    if (!cut && !ink) { bad.push(`fill ${f || '(none)'} is not one of the palette's`); continue; }
    if (attr(tag, 'fill-rule') === 'evenodd') bad.push('fill-rule evenodd not allowed (nonzero: cut holes with data-cut or wind them the other way)');
    parts.push([d.replace(/\s+/g, ' ').trim(), ink]); }
  if (!parts.length) bad.push('no paths');
  const ink = parts.filter(([, k]) => k !== 'x').flatMap(([d]) => parsePath(d, 8)), b = ink.length ? bounds(ink) : [0, 0, 0, 0];
  if (b[0] < MARGIN - 0.5 || b[1] < MARGIN - 0.5 || b[2] > BOX - MARGIN + 0.5 || b[3] > BOX - MARGIN + 0.5) bad.push(`ink reaches ${b.map((v) => Math.round(v)).join(',')}: keep every part within ${MARGIN}…${BOX - MARGIN}`);
  return { parts, b: b.map((v) => Math.round(v * 10) / 10), bad, bytes: parts.reduce((a, [d]) => a + d.length, 0) };
}
export function readSet(dir) {
  const bad = [], fp = join(dir, 'set.json'); if (!existsSync(fp)) return { bad: ['no set.json'] };
  let meta; try { meta = JSON.parse(readFileSync(fp, 'utf8')); } catch (e) { return { bad: [`set.json: ${e.message}`] }; }
  const pal = meta.palette || {}; for (const k of Object.keys(pal)) if (!INKS.includes(k)) bad.push(`palette key ${k} (use ${INKS.join(' ')})`);
  if (!Object.keys(pal).length) bad.push('no palette'); for (const [k, v] of Object.entries(pal)) if (!/^#[0-9a-f]{6}$/i.test(v)) bad.push(`palette ${k} ${v} is not #rrggbb`);
  for (const k of ['studio', 'club', 'batch', 'subject', 'town', 'letters']) if (meta[k] == null) bad.push(`set.json has no ${k}`);
  const marks = {}; for (const k of KINDS) { const f = join(dir, `${k}.svg`); if (!existsSync(f)) { bad.push(`no ${k}.svg`); continue; } const m = readMark(readFileSync(f, 'utf8'), pal); bad.push(...(m.bad || []).map((x) => `${k}: ${x}`)); if (m.parts) marks[k] = { parts: m.parts, b: m.b, bytes: m.bytes }; }
  if (!existsSync(join(dir, 'style.svg'))) bad.push('no style.svg (the style sheet, first)'); if (!existsSync(join(dir, 'ideas.svg'))) bad.push('no ideas.svg (the broad first pass)'); if (!existsSync(join(dir, 'notes.md'))) bad.push('no notes.md (the review and the iteration)');
  return { meta, marks, bad: [...new Set(bad)] };
}

// ---- pictures ----
const GREENS = ['#0f1f14', '#2b4a2e', '#4f7a4a', '#7fa673', '#b6d29b', '#e6f2cf'];
const tvTone = (c) => { const l = lightOf(c); return l > 0.78 ? GREENS[5] : l > 0.55 ? GREENS[4] : l > 0.35 ? GREENS[3] : GREENS[2]; };
function maskSvg(spec, n, z, tv) { const m = logoMask(spec, n); let r = ''; for (let i = 0; i < n * n; i++) if (m[i]) { const c = partColour(spec, m[i]); r += `<rect x="${(i % n) * z}" y="${Math.floor(i / n) * z}" width="${z}" height="${z}" fill="${tv ? tvTone(c) : c}"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n * z}" height="${n * z}" style="background:${tv ? GREENS[0] : '#fff'};image-rendering:pixelated">${r}</svg>`; }
async function shoot(html, out, width) {
  const { chromium } = await import('playwright').catch(() => createRequire(import.meta.url)('playwright')); const b = await chromium.launch(), p = await b.newPage({ viewport: { width, height: 400 }, deviceScaleFactor: 1 });
  await p.setContent(html); await p.screenshot({ path: out, fullPage: true }); await b.close(); return out; }
export async function preview(dir, out) {
  const s = readSet(dir); out ||= join(dir, 'preview.png'); const id = (k) => artId(s.meta?.batch ?? 0, s.meta?.club ?? 'X', s.meta?.studio ?? 'x', k);
  const rows = KINDS.filter((k) => s.marks?.[k]).map((k) => { const sp = studioArtSpec({ palette: s.meta.palette, marks: s.marks }, k, `${id(k)}#${Date.now()}`);
    return `<div class=row><div class=lab>${k}<br><small>${s.meta?.letters?.[k] || ''}</small></div>
      <div class="big chk">${logoSvg(sp, 512)}</div>
      <div class=col><div class=chk>${logoSvg(sp, 128)}</div><div class=dark>${logoSvg(sp, 128)}</div><div class=wh>${logoSvg(sp, 48)} ${logoSvg(sp, 24)}</div></div>
      <div class=col><small>TV 48 · 24 · 11</small>${maskSvg(sp, 48, 3)}${maskSvg(sp, 48, 3, true)}<div>${maskSvg(sp, 24, 4, true)} ${maskSvg(sp, 11, 6, true)}</div></div></div>`; }).join('');
  const html = `<html><body style="margin:0;font:13px system-ui;background:#e9e7e1"><style>.row{display:flex;gap:14px;padding:12px;border-bottom:1px solid #ccc;align-items:flex-start}.lab{width:70px;font-weight:600}.col{display:flex;flex-direction:column;gap:8px}
    .chk{background:repeating-conic-gradient(#ddd 0 25%,#f6f6f6 0 50%) 0 0/24px 24px;line-height:0;outline:1px dashed #999}.dark{background:#1b1b1f;line-height:0}.wh{background:#fff;padding:4px}svg{display:block}.wh svg{display:inline-block}</style>
    <div style="padding:10px 12px;background:#fff"><b>${s.meta?.studio} · ${s.meta?.club} · batch ${s.meta?.batch}</b> — ${s.meta?.subject} · ${s.meta?.town} · palette ${Object.entries(s.meta?.palette || {}).map(([k, v]) => `<span style="display:inline-block;width:14px;height:14px;background:${v};border:1px solid #888;vertical-align:middle"></span>${k}`).join(' ')}
    ${s.bad.length ? `<div style="color:#b00;margin-top:6px">${s.bad.map((x) => `✗ ${x}`).join('<br>')}</div>` : '<div style="color:#070;margin-top:6px">✓ follows the file rules</div>'}</div>${rows}</body></html>`;
  await shoot(html, out, 1000); return { out, bad: s.bad };
}
export async function raw(file, out) { out ||= file.replace(/\.svg$/, '.png'); const svg = readFileSync(file, 'utf8'); await shoot(`<html><body style="margin:0;background:#e9e7e1">${svg}</body></html>`, out, 1400); return out; }

// ---- everything into the game ----
export function build() {
  const index = {}; let n = 0, bad = 0;
  for (const bd of existsSync(WORK) ? readdirSync(WORK).filter((x) => /^b\d$/.test(x)) : []) { const batch = +bd.slice(1);
    for (const club of readdirSync(join(WORK, bd)).filter((x) => statSync(join(WORK, bd, x)).isDirectory())) { const sets = {};
      for (const st of readdirSync(join(WORK, bd, club)).filter((x) => statSync(join(WORK, bd, club, x)).isDirectory())) { const s = readSet(join(WORK, bd, club, st));
        if (s.bad.length) { bad++; console.log(`✗ ${bd}/${club}/${st}: ${s.bad.join('; ')}`); }
        if (!KINDS.every((k) => s.marks?.[k])) continue;
        sets[st] = { studio: st, subject: s.meta.subject, town: s.meta.town, letters: s.meta.letters, palette: s.meta.palette, about: s.meta.about || {}, pick: s.meta.pick || null, ok: !s.bad.length,
          marks: Object.fromEntries(KINDS.map((k) => [k, { parts: s.marks[k].parts, b: s.marks[k].b }])) }; n++; }
      if (Object.keys(sets).length) { mkdirSync(join(OUT, bd), { recursive: true }); writeFileSync(join(OUT, bd, `${club}.json`), JSON.stringify(sets)); (index[bd] ||= {})[club] = Object.keys(sets); } } }
  mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, 'index.json'), JSON.stringify(index)); console.log(`${n} sets written${bad ? `, ${bad} with problems` : ''}`); return index;
}

if (process.argv[1] && basename(process.argv[1]) === 'studio-art.mjs') {
  const [cmd, a, b] = process.argv.slice(2);
  if (cmd === 'check') { const s = readSet(resolve(a)); console.log(s.bad.length ? s.bad.map((x) => `✗ ${x}`).join('\n') : '✓ follows the file rules'); for (const [k, m] of Object.entries(s.marks || {})) console.log(`  ${k}: ${m.parts.length} parts, ${m.bytes} bytes, bounds ${m.b.join(',')}`); process.exitCode = s.bad.length ? 1 : 0; }
  else if (cmd === 'preview') { const r = await preview(resolve(a), b && resolve(b)); console.log(r.out); if (r.bad.length) console.log(r.bad.map((x) => `✗ ${x}`).join('\n')); }
  else if (cmd === 'raw') console.log(await raw(resolve(a), b && resolve(b)));
  else if (cmd === 'build') build();
  else console.log('check <set dir> | preview <set dir> [out.png] | raw <svg> [out.png] | build');
}
