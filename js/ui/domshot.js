// A piece of the game's own page taken as a picture: a trick's card as ui/trickcard.js prints it, the Book as the
// game lists it. The element's own markup and the page's own styles and faces, put in an SVG and drawn to a canvas, so
// what the TV films (ui/channels/filmed.js) is the card itself, not a copy of it. → a promise of the canvas (null where
// the browser will not draw it: no page, or a picture it will not let be read back)
import { FONTS } from '../content/assets.js';

let styles = null;
// the page's styles, and the faces they use, as one style sheet with the faces carried in it (fetched once)
function pageStyles() {
  if (styles) return styles;
  const asText = (url) => fetch(url).then((r) => (r.ok ? r.text() : '')).catch(() => '');
  const asData = (url) => fetch(url).then((r) => r.blob()).then((b) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); })).catch(() => null);
  const sheets = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.href).filter((u) => u.startsWith(location.origin) && !/fonts\.css/.test(u));
  const faces = Object.values(FONTS).filter((f) => f.files?.length).map(async (f) => { const data = await asData(new URL(f.files[0], location.href).href); return data ? `@font-face{font-family:"${f.family}";src:url(${data});}` : ''; });
  styles = Promise.all([Promise.all(faces), Promise.all(sheets.map(asText))]).then(([fs, css]) => fs.join('') + css.join('\n'));
  return styles;
}
// el: an element of the page's own making; → its picture, `scale` canvas pixels to each of its own
export async function domPicture(el, scale = 2) {
  if (typeof document === 'undefined' || !document.body) return null;
  const css = await pageStyles(), box = document.createElement('div');
  Object.assign(box.style, { position: 'absolute', left: '-9999px', top: '0', pointerEvents: 'none' }); box.append(el); document.body.append(box);
  const w = Math.ceil(el.offsetWidth), h = Math.ceil(el.offsetHeight), body = getComputedStyle(document.body);
  const vars = document.documentElement.style.cssText.replace(/"/g, "'"), xml = new XMLSerializer().serializeToString(el); box.remove();
  if (!w || !h) return null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" style="${vars.replace(/&/g, '&amp;').replace(/</g, '&lt;')};font-family:${body.fontFamily.replace(/"/g, "'")};font-size:${body.fontSize};color:${body.color};line-height:${body.lineHeight}"><style><![CDATA[${css.replace(/]]>/g, '')}]]></style>${xml}</div></foreignObject></svg>`;
  const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  try { await img.decode(); } catch { return null; }
  const cv = document.createElement('canvas'); cv.width = w * scale; cv.height = h * scale; const c = cv.getContext('2d', { willReadFrequently: true });
  c.scale(scale, scale); c.drawImage(img, 0, 0);
  try { c.getImageData(0, 0, 1, 1); } catch { return null; } // (a picture the browser will not let be read back is no use to film)
  return cv;
}
