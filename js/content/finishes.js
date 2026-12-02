// Finishes: what a thing is made of, for everything that can be dressed (a sign's name, class line and backing, a
// card's backing and ink, a wallet, a jacket, their symbols and a crown). The eight dice materials are here as
// finishes, drawn in CSS to stand beside the rendered dice, and with them the cloths and hides gear is cut from.
// A finish is { m, color, glint, sparkle }: the material, its base colour, a highlight that sweeps across it now and
// then, and points of light that twinkle on it. Any finish can go on any part. Drawn in css/style.css (.fin-*).
// breaks: how a thing made of it fails when its sign goes dark (ui/sign.js): 'shatter' (pieces fall, what is left is
// broken through), 'crack' (it stays, split), 'dent' (it dulls and buckles), 'dull' (it only goes dark and limp).
// thick: how thick a card, a pass, a wallet or a jacket of it is, against card stock at 1 (ui/thing.js).
import { FONTS } from './assets.js';
export const FINISHES = {
  // the dice materials
  plastic: { name: 'Plastic', kind: 'dice', breaks: 'crack', thick: 1.6, text: 'Glossy and even, a soft highlight.' },
  glass: { name: 'Glass', kind: 'dice', breaks: 'shatter', thick: 2.6, text: 'Clear, tinted through its depth; what is behind it shows.' },
  metal: { name: 'Metal', kind: 'dice', breaks: 'dent', thick: 1.4, text: 'Polished, banded with what it reflects.' },
  sparkling: { name: 'Sparkling', kind: 'dice', breaks: 'crack', thick: 1.8, text: 'Glitter under a clear coat.' },
  glimmering: { name: 'Glimmering', kind: 'dice', breaks: 'shatter', thick: 2.4, text: 'Frosted, with a fine shimmer in it.' },
  swirling: { name: 'Swirling', kind: 'dice', breaks: 'shatter', thick: 2.6, text: 'Clear resin with ribbons of colour turning inside.' },
  diamond: { name: 'Diamond', kind: 'dice', breaks: 'shatter', thick: 3, text: 'Cut in facets that split the light.' },
  bone: { name: 'Bone', kind: 'dice', breaks: 'crack', thick: 2, text: 'Warm ivory, a little worn, with a grain.' },
  // paper
  paper: { name: 'Card stock', kind: 'paper', breaks: 'dull', thick: 1, text: 'Pressed paper with a fine tooth: what a printed card is.' },
  // cloth, hide, skin and fur
  leather: { name: 'Leather', kind: 'cloth', breaks: 'dull', thick: 2.2, text: 'Pebbled hide with a low sheen.' },
  nappa: { name: 'Fine leather', kind: 'cloth', breaks: 'dull', thick: 1.3, text: 'Smooth, supple leather as jackets are made of: a fine, tight grain and a soft sheen.' },
  croc: { name: 'Crocodile', kind: 'cloth', breaks: 'dull', thick: 2.6, text: 'Big square scales with deep seams between.' },
  snake: { name: 'Snakeskin', kind: 'cloth', breaks: 'dull', thick: 1.8, text: 'Small scales like fingernails, each lapping over the ones below.' },
  dragon: { name: 'Dragonhide', kind: 'cloth', breaks: 'dull', thick: 3, text: 'Big ridged scales, pointed and lapped, a sheen of colour moving over them.' },
  tape: { name: 'Duct tape', kind: 'cloth', breaks: 'dull', thick: 1.6, text: 'Silver coating over a cloth scrim: half shiny, wholly dependable.' },
  suede: { name: 'Suede', kind: 'cloth', breaks: 'dull', thick: 2, text: 'Brushed and matte: it drinks the light.' },
  velvet: { name: 'Velvet', kind: 'cloth', breaks: 'dull', thick: 2, text: 'Deep pile, bright where it turns to the light.' },
  fur: { name: 'Fur', kind: 'cloth', breaks: 'dull', thick: 3.4, text: 'Long soft hair, lying one way.' },
  silk: { name: 'Silk', kind: 'cloth', breaks: 'dull', thick: 1, text: 'Smooth, with long soft bands of light.' },
  denim: { name: 'Denim', kind: 'cloth', breaks: 'dull', thick: 1.6, text: 'A diagonal twill.' },
  canvas: { name: 'Canvas', kind: 'cloth', breaks: 'dull', thick: 1.6, text: 'A plain open weave.' },
  wool: { name: 'Wool', kind: 'cloth', breaks: 'dull', thick: 2.4, text: 'Soft and flecked.' },
  vinyl: { name: 'Vinyl', kind: 'cloth', breaks: 'crack', thick: 1.4, text: 'Slick and shiny, a hard highlight.' },
};

export const FINISH_IDS = Object.keys(FINISHES);
export const finishOf = (f) => (f && FINISHES[f.m] ? { m: f.m, color: /^#[0-9a-f]{6}$/i.test(f.color || '') ? f.color : '', glint: !!f.glint, sparkle: !!f.sparkle } : null);

// ---------- wallets and jackets ----------
// What a wallet or a jacket can be made to look like (its `look`), within what their shapes allow. Anything left out is
// read from the entry as it was before looks: its colour, and a material guessed from its name.
// A wallet is one of three types, and a jacket one of a few styles; within each, its parts can be set: what each is
// made of and its colour, and the details its shape has.
//   billfold  folds in two; its cover swings open: your cards inside the cover, your passes in the other leaf
//   clasped   a pouch with a flap, held shut by its clasp; the flap lifts: cards and passes stand in it
//   clutch    long and low, hinged along its bottom edge: it opens like a hot dog bun, passes in the back, cards in the front
// Hardware adorns it rather than being what it is made of: its closure (a clasped pouch's or a clutch's: a snap with
// its cap outside and its socket under it, a sewn button, a magnet, a zip, a strip of tape over the seam that lifts
// away with the flap and leaves its glue behind, a turn-lock clasp), a chain hanging from a
// ring at its side, and rivets at its corners, each of a material and colour (look.hardware, look.chain) and a size.
//   clip      a band over the stack: everything it holds is in plain sight
export const WALLET_TYPES = { billfold: 'Billfold', clasped: 'Clasped', clutch: 'Clutch', clip: 'Clip' };
export const WALLET_CLASPS = { snap: 'Snap', button: 'Button', magnet: 'Magnet', zip: 'Zip', tape: 'Duct tape over the seam', turnlock: 'Turn-lock clasp', none: 'None' };
export const JACKET_STYLES = { blazer: 'Blazer', bomber: 'Bomber', coat: 'Long coat', parka: 'Parka', puffer: 'Puffer', tux: 'Tuxedo' };
export const JACKET_COLLARS = { lapel: 'Lapels', shawl: 'Shawl lapels', stand: 'Stand collar', crew: 'Crew neck', hood: 'Hood' };
export const JACKET_TIES = { bow: 'Bow tie', long: 'Necktie', longtie: 'Long tie (to the waist: tucked in, unless the coat is worn open)', none: 'None' };
// what a tie and a pocket square are printed with: plain, or a pattern in a second colour (its ink)
export const SILK_PATTERNS = { plain: 'Plain', stripes: 'Repp stripes', dots: 'Polka dots', checks: 'Checks', diamonds: 'Diamonds', paisley: 'Paisley' };
// patches sewn on: none, so many, or as many as the wearer's journey has earned (runs played, floors reached, crowns)
export const JACKET_BADGES = { 0: 'None', 1: '1', 2: '2', 3: '3', 4: '4', 6: '6', 8: '8', 10: '10', journey: 'As many as your journey has earned' };
export const JACKET_CLOSURES = { buttons: 'Buttons', zip: 'Zip', open: 'Worn open' };
// a sleeve's end: a band of knit ribbing, a band of the trim, the sleeve turned back on itself, or plain (cuffDepth: how deep)
export const JACKET_CUFFS = { rib: 'Ribbed knit band', band: 'Band of the trim', turn: 'Turned back', none: 'Plain' };
// what a style is unless its look says otherwise
const STYLE = { blazer: { collar: 'lapel', closure: 'buttons', buttons: 2, length: 0, pockets: 2, ribbed: false, cuff: 'none', cuffDepth: 3 }, bomber: { collar: 'stand', closure: 'zip', buttons: 0, length: 0, pockets: 2, ribbed: true, cuff: 'rib', cuffDepth: 4.5 },
  coat: { collar: 'lapel', closure: 'buttons', buttons: 3, length: 10, pockets: 2, ribbed: false, cuff: 'turn', cuffDepth: 5.5 }, parka: { collar: 'hood', closure: 'zip', buttons: 0, length: 5, pockets: 2, ribbed: false, cuff: 'turn', cuffDepth: 3 },
  puffer: { collar: 'stand', closure: 'zip', buttons: 0, length: 3, pockets: 2, ribbed: false, cuff: 'band', cuffDepth: 3 },
  tux: { collar: 'shawl', closure: 'buttons', buttons: 1, length: 2, pockets: 2, ribbed: false, cuff: 'none', cuffDepth: 3 } };
// bounds for the numbers a look can set (kept to what the drawn shapes can show)
export const LOOK_BOUNDS = { hwSize: [0.6, 1.6], links: [8, 40], buttons: [0, 4], flap: [8, 26], round: [2, 14], length: [0, 12], cuffDepth: [2, 7], pockets: [0, 2], slots: [0, 8], keep: [2, 24], passes: [1, 6], tickets: [1, 8] };
const GUESS = [['leather', 'leather'], ['suede', 'suede'], ['velvet', 'velvet'], ['denim', 'denim'], ['silk', 'silk'], ['royal', 'silk'], ['cloth', 'canvas'], ['bomber', 'canvas'], ['tape', 'tape'], ['dragon', 'dragon'], ['neon', 'vinyl'], ['rain', 'vinyl'],
  ['silver', 'metal'], ['magnetic', 'metal'], ['diamond', 'diamond'], ['down', 'silk'], ['sports', 'silk'], ['long', 'wool'], ['reading', 'wool'], ['standard', 'wool']];
const guessMat = (name, id) => (GUESS.find(([w]) => `${id} ${name}`.toLowerCase().includes(w)) || [0, 'canvas'])[1];
// How worn it is (0: new, to 1: worn through at its stress points: its edges, seams, the tops of its swells, where it
// tears and frays), and, worn at all, how its wear shows: how far its colour fades (wearFade), how scuffed and
// scratched it is (wearScuff), how readily it tears where it is most worn (wearTear). On, from a word in its name, or
// set: true is half worn.
export const wearLook = (L, named) => ({ wear: L.wear === true ? 0.5 : L.wear === false ? 0 : unit(L.wear, named ? 0.5 : 0), wearFade: unit(L.wearFade, 0.75), wearScuff: unit(L.wearScuff, 0.5), wearTear: unit(L.wearTear, 0) });
const clamp = (k, v, d) => { const [lo, hi] = LOOK_BOUNDS[k]; const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
// a look's emblem: a symbol, its colour and the material it is made of (none: drawn plain)
// a mark worked into its surface (ui/dice3d.js marked): words and a symbol, etched, embossed, engraved or burnt in
export const MARK_HOWS = { etch: 'Etched (the shine dulled to a frost)', emboss: 'Embossed (pressed up)', engrave: 'Engraved (cut in)', burn: 'Burnt in' };
// (its words in any of the game's faces, as a sign's are: content/assets.js FONTS; each piece has one that suits it)
const faceOr = (f, d) => (FONTS[f] ? f : d);
const markOf = (M, font = 'engraved') => (M && (M.text || M.symbol) ? { text: String(M.text || '').replace(/[\u0000-\u001f]/g, '').slice(0, 14), symbol: typeof M.symbol === 'string' ? M.symbol : '', how: MARK_HOWS[M.how] ? M.how : 'engrave', font: faceOr(M.font, font) } : null);
const emblem = (L) => (L.symbol?.id ? { id: L.symbol.id, color: L.symbol.color || '#ffffff', mat: FINISHES[L.symbol.mat] ? L.symbol.mat : '' } : null);
// a part of a piece ({ mat, color }): its own, or the piece's
const part = (P, mat, color) => ({ mat: FINISHES[P?.mat] ? P.mat : mat, color: P?.color || color });
export function walletLook(id, W = {}) {
  const L = W.look || {}, nm = `${id} ${W.name || ''}`.toLowerCase(), mat = FINISHES[L.mat] ? L.mat : guessMat(W.name, id), color = L.color || W.color || '#8d8478';
  const type = WALLET_TYPES[L.type] ? L.type : /clutch/.test(nm) ? 'clutch' : /clip/.test(nm) || L.clasp === 'clip' ? 'clip' : /zip|snap|chain|magnet|tape/.test(nm) || WALLET_CLASPS[L.clasp] ? 'clasped' : 'billfold';
  return { type, mat, color, trim: L.trim || '', lining: L.lining || '', glint: !!L.glint, sparkle: !!L.sparkle, ...wearLook(L, /worn/.test(nm)), stitch: L.stitch ?? /leather|cloth/.test(nm),
    clasp: WALLET_CLASPS[L.clasp] ? L.clasp : /zip/.test(nm) ? 'zip' : /tape/.test(nm) ? 'tape' : /magnet/.test(nm) ? 'magnet' : 'snap', // (a chain was once a clasp: it is a chain on a snap now)
    // (a tape closure's strip is classic grey duct tape unless its colour is chosen)
    hardware: { ...part(L.hardware, 'metal', (L.clasp || (/tape/.test(nm) ? 'tape' : '')) === 'tape' ? '#7d828a' : '#d4dae4'), size: clamp('hwSize', L.hardware?.size, 1) },
    chain: (L.chain?.on ?? (L.clasp === 'chain' || /chain/.test(nm))) ? { ...part(L.chain, FINISHES[L.hardware?.mat] ? L.hardware.mat : 'metal', L.hardware?.color || '#d4dae4'), links: clamp('links', L.chain?.links, 22) } : null,
    rivets: !!L.rivets, mark: markOf(L.mark),
    flap: clamp('flap', L.flap, 15), round: clamp('round', L.round, 6), pocket: part(L.pocket, mat, color), symbol: emblem(L),
    wad: L.wad?.on ? part(L.wad, 'paper', '#8fbf86') : null }; // a clip's wad under its arm: off unless the look turns it on (any material)
}
// words a piece carries: at most n characters (a default when none are given; '' left blank)
const words = (v, n, d) => (typeof v === 'string' ? v : d).replace(/[\u0000-\u001f]/g, '').slice(0, n);
// journey: how many patches its wearer's journey has earned (ui/gear.js jacketSpec), when its patches follow it
export function jacketLook(id, J = {}, journey = 0) {
  const L = J.look || {}, nm = `${id} ${J.name || ''}`.toLowerCase(), color = L.color || J.color || '#5b6378';
  const tux = L.style === 'tux' || (!JACKET_STYLES[L.style] && /tux/.test(nm)), mat = tux ? 'silk' : FINISHES[L.mat] ? L.mat : L.style === 'puffer' ? 'vinyl' : guessMat(J.name, id).replace(/^leather$/, 'nappa'); // (a leather jacket, unless set otherwise, is the fine leather clothes are made of) // a tuxedo is silk, all of it, whatever it was set to
  const style = JACKET_STYLES[L.style] ? L.style : /tux/.test(nm) ? 'tux' : /long|reading|regal/.test(nm) ? 'coat' : /bomber|down|sports|leather/.test(nm) ? 'bomber' : /rain/.test(nm) ? 'parka' : 'blazer', S = STYLE[style];
  // (its lining: a colour, what it is made of, and a pattern printed on it in a second colour; a tuxedo's is silk)
  return { style, mat, color, sleeveless: !!L.sleeveless, torn: !!L.sleeveless && !!L.torn, // (its sleeves left off, hemmed round the armholes; or torn off) lining: L.lining || '', liningMat: FINISHES[L.liningMat] ? L.liningMat : tux ? 'silk' : 'canvas', liningPattern: SILK_PATTERNS[L.liningPattern] ? L.liningPattern : 'plain', liningInk: hex(L.liningInk, '#c8a24a'), glint: !!L.glint, sparkle: !!L.sparkle, ...wearLook(L, /worn|reading/.test(nm)), ribbed: L.ribbed ?? S.ribbed,
    cuff: JACKET_CUFFS[L.cuff] ? L.cuff : (L.ribbed ?? S.ribbed) ? 'rib' : L.trim?.color && S.cuff === 'none' ? 'band' : S.cuff, cuffDepth: clamp('cuffDepth', L.cuffDepth, S.cuffDepth),
    collar: JACKET_COLLARS[L.collar] ? L.collar : S.collar, closure: JACKET_CLOSURES[L.closure] ? L.closure : S.closure, buttons: clamp('buttons', L.buttons, S.buttons), buttonColor: L.buttonColor || '',
    length: clamp('length', L.length, S.length), pockets: clamp('pockets', L.pockets, S.pockets), sleeves: tux ? { mat: 'silk', color: L.sleeves?.color || color } : part(L.sleeves, mat, color), trim: tux ? { mat: 'silk', color: L.trim?.color || '#0b0b0d' } : part(L.trim, mat, L.lining || ''), symbol: emblem(L),
    // a tuxedo's shirt front, its tie and the square in its breast pocket (any jacket may have them)
    shirt: (L.shirtOn ?? (style === 'tux' || !!L.shirt)) ? hex(L.shirt, '#f7f5ef') : null, shirtMat: FINISHES[L.shirtMat] ? L.shirtMat : 'canvas', tie: JACKET_TIES[L.tie] ? L.tie : style === 'tux' ? 'bow' : 'none', tieColor: hex(L.tieColor, '#0b0b0d'), square: (L.squareOn ?? (style === 'tux' || !!L.square)) ? hex(L.square, '#f7f5ef') : null,
    tiePattern: SILK_PATTERNS[L.tiePattern] ? L.tiePattern : 'plain', tieInk: hex(L.tieInk, '#c8a24a'), squarePattern: SILK_PATTERNS[L.squarePattern] ? L.squarePattern : 'plain', squareInk: hex(L.squareInk, '#8a1c2b'),
    badges: Math.min(10, L.badges === 'journey' || (L.badges == null && /sports|leather/.test(nm)) ? journey : Math.max(0, L.badges | 0)), journey: L.badges === 'journey' || (L.badges == null && /sports|leather/.test(nm)),
    // patches at the elbows (a reading jacket's, unless turned off), a letter on the chest (a sports jacket's), a club's patch on the back (a leather one's)
    elbows: (L.elbows?.on ?? /reading/.test(nm)) ? part(L.elbows, 'suede', '#5e3d24') : null,
    letter: (L.letter?.on ?? /sports/.test(nm)) ? { text: words(L.letter?.text, 3, 'R').toUpperCase(), font: faceOr(L.letter?.font, 'varsity'), mat: FINISHES[L.letter?.mat] ? L.letter.mat : 'wool', color: hex(L.letter?.color, '#f4efe2'), edge: hex(L.letter?.edge, '#c8102e') } : null,
    patch: (L.patch?.on ?? /leather/.test(nm)) ? { font: faceOr(L.patch?.font, 'club'), top: words(L.patch?.top, 18, 'ROLLING').toUpperCase(), bottom: words(L.patch?.bottom, 18, 'PARADISE').toUpperCase(), symbol: L.patch && 'symbol' in L.patch ? (typeof L.patch.symbol === 'string' && L.patch.symbol ? L.patch.symbol : null) : 'skull',
      color: hex(L.patch?.color, '#141414'), ink: hex(L.patch?.ink, '#f2f2f2'), edge: hex(L.patch?.edge, '#c9c9c9') } : null };
}
// a new wallet or jacket from the Gear maker starts as this
export const NEW_WALLET = { name: 'New Wallet', color: '#7a4b2a', slots: 2, keep: 8, passes: 1, tickets: 3, price: 1000, level: 0, look: { type: 'billfold', mat: 'leather', stitch: true } };
export const NEW_JACKET = { name: 'New Jacket', color: '#5b6378', effect: 'New · Untested', mods: {}, price: 200, level: 0, look: { style: 'blazer', mat: 'wool' } };

// ---------- drinks ----------
// A drink is a vessel and what is in it, and everything made in Build mode's Gear maker (Drinks):
//   vessel: its shape (DRINK_VESSELS) · mat, color: what the vessel is made of (any finish) · rim: { mat, color } a band
//   round its lip · crust: salt, sugar or chili round the lip
//   liquid: { mat (DRINK_LIQUIDS), color, alpha (how much of its colour: 1 as dyed … 0 clear, none at all), top: a second colour floating on it (layer: on or off) } (rim, inner: on or
//   off as well, and strawOn) · foam: a head on it (0 to 1)
//   ice: cubes in it (0 to 16, as many as fit: they float, filling it from the top down) · inner: { color } a shot glass sunk in it, of another drink · glow: the drink glows, lit from within
//   fizz: bubbles rise through it · sparkle: points of every colour drift in it · steam: it is hot · slosh: it moves
//   with the glass (on unless turned off) · straw: its colour (strawMat: its finish, plastic by default;
//   strawStripe: a second colour spiralling round it) · garnish (DRINK_GARNISHES) and garnishColor (an
//   umbrella's paper, a cherry, an olive, the fruit, the mint) · toy (DRINK_TOYS) and toyColor: something in it ·
//   crustColor, fizzColor, foamColor · liquid.gradient, .bottom, .blend: a bottom colour rising into the top · art (DRINK_ART)
//   and artColor: drawn in the foam · sprinkles ('one', 'rainbow'), sprinkleColor · whip, whipColor · boba (0 to 30),
//   bobaColor, bobaMix (every colour) · gems (0 to 3) and gemColor: cut gems dropped in · coins (0 to 6) and coinColor
export const DRINK_VESSELS = { tumbler: 'Tumbler', tall: 'Tall glass', mug: 'Mug', cup: 'Teacup and saucer', goblet: 'Goblet', coupe: 'Coupe', martini: 'Martini glass', shot: 'Shot glass' };
// a head of foam: a dome with bubbles in it, or one smooth layer (from a beer's thin head to a cappuccino's thick one)
// what rises off it: steam (soft plumes, billowing up and away) or flame (tongues standing on it, flickering)
export const DRINK_STEAMS = { steam: 'Steam', flame: 'Flame' };
export const DRINK_FOAMS = { bubbles: 'Bubbly dome', smooth: 'Smooth head' };
export const DRINK_LIQUIDS = { liquid: 'Clear (see through it)', cream: 'Creamy', syrup: 'Glossy and deep', chromatic: 'Every colour at once' };
// on the rim or standing in it
export const DRINK_GARNISHES = { lemon: 'A slice of lemon', lime: 'A slice of lime', orange: 'A slice of orange', pineapple: 'A wedge of pineapple', cucumber: 'A slice of cucumber', mint: 'A sprig of mint', celery: 'A stalk of celery' };
// what things are skewered on (the straw: threaded on it), and what can be skewered, or dropped loose in the drink
// marshmallows: untoasted, toasted brown, or burnt
export const DRINK_TOASTS = { raw: 'Untoasted', browned: 'Toasted brown', burnt: 'Burnt' };
export const DRINK_SWORDS = { broad: 'A broadsword', rapier: 'A rapier (its swept hilt)', cutlass: 'A cutlass' };
export const DRINK_PICKS = { pick: 'A cocktail pick', sword: 'A plastic sword', umbrella: 'A paper umbrella', straw: 'The straw' };
export const DRINK_BITS = { cherry: 'A cherry', olive: 'An olive', tomato: 'A cherry tomato', onion: 'A cocktail onion', cucumber: 'A piece of cucumber' };
export const DRINK_CRUSTS = { salt: 'Salt', sugar: 'Sugar', chili: 'Chili' };
export const DRINK_ART = { swirl: 'A swirl', leaf: 'A leaf', heart: 'A heart', infinity: 'An infinity', palm: 'A palm tree', chip: 'A chip' };
export const DRINK_SPRINKLES = { one: 'In one colour', rainbow: 'Every colour' };
export const DRINK_TOYS = { starfish: 'A starfish', diver: 'A diver (in a dome helmet)', scuba: 'A scuba diver (swimming)', duck: 'A rubber duck' };
// each garnish's and crust's own colour, until one is chosen
const GARNISH_COLORS = { lemon: '#ffe45c', lime: '#a7e26a', orange: '#ffad45', pineapple: '#ffd84a', cucumber: '#cfeaa2', mint: '#3fae4a', celery: '#9cd46a' };
const CRUST_COLORS = { salt: '#ffffff', sugar: '#fffdf5', chili: '#d8341f' };
const DRINK_LOOKS = {
  soda: { vessel: 'tall', fizz: true, foam: 0.35, straw: '#ff5b6e', ice: 2 },
  water: { vessel: 'tumbler', ice: 3, garnish: 'lemon' },
  coffee: { vessel: 'tall', ice: 2, liquid: { top: '#e8d9c2' }, straw: '#2b2b33' },
  milk: { vessel: 'mug', mat: 'plastic', color: '#f3ead8', liquid: { mat: 'cream' }, foam: 0.75, steam: true },
  tea: { vessel: 'cup', mat: 'plastic', color: '#f6f1e6', rim: { mat: 'metal', color: '#d9b45a' }, garnish: 'lemon', foam: 0.6, foamColor: '#f4e6cc', steam: true },
  juice: { vessel: 'goblet', garnish: 'orange', straw: '#3fb86b', crust: 'sugar' },
  special: { vessel: 'coupe', pick: 'umbrella', pickColor: '#ff5fa8', skewer: ['cherry'], fizz: true, toy: 'starfish' },
  royal: { vessel: 'goblet', rim: { mat: 'metal', color: '#e8c35a' }, fizz: true, pick: 'sword', pickColor: '#e8c35a', skewer: ['cherry', 'cherry'] },
  diamond: { vessel: 'coupe', mat: 'diamond', liquid: { mat: 'chromatic' }, sparkle: true, fizz: true, glow: true, gems: 1 },
};
// what is skewered and what is loose in it, and the spice in it (a cherry, an olive or an umbrella once set as the
// garnish is now on a pick: an olive or a cherry on a cocktail pick, the umbrella the pick itself)
function bitsOf(K) {
  const was = K.garnish, pickOf = DRINK_PICKS[K.pick] ? K.pick : was === 'umbrella' ? 'umbrella' : was === 'olive' || was === 'cherry' ? 'pick' : null;
  const on = Array.isArray(K.skewer) ? K.skewer : K.skewer && typeof K.skewer === 'object' ? [0, 1, 2].map((k) => K.skewer[k]) : was === 'olive' || was === 'cherry' ? [was] : []; // (set one at a time in the maker: by place)
  const skewer = pickOf ? on.slice(0, 3).map((k) => (DRINK_BITS[k] ? k : null)) : [];
  return { pick: pickOf, pickColor: hex(K.pickColor, was === 'umbrella' ? hex(K.garnishColor, '#ff5fa8') : pickOf === 'pick' ? '#e3cf9f' : '#ff5fa8'), pickMat: FINISHES[K.pickMat] ? K.pickMat : null, swordStyle: DRINK_SWORDS[K.swordStyle] ? K.swordStyle : 'broad', reach: Math.max(0, Math.min(1, Number.isFinite(+K.reach) && K.reach !== null && K.reach !== '' ? +K.reach : 0.4)), skewer,
    loose: Object.fromEntries(Object.keys(DRINK_BITS).map((k) => [k, Math.max(0, Math.min(6, K.loose?.[k] | 0))])),
    spice: Math.max(0, Math.min(1, +K.spice || 0)), spiceColor: hex(K.spiceColor, '#8a2f17'), marsh: Math.max(0, Math.min(6, K.marsh | 0)), marshToast: DRINK_TOASTS[K.marshToast] ? K.marshToast : 'raw' };
}
const hex = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : d);
// (a colour at a strength: 1 the colour itself, 0 none of it, so the material shows as it is: white plastic, bare
// metal, clear glass; between, the colour that far toward it)
const strength = (v) => Math.max(0, Math.min(1, Number.isFinite(+v) && v !== null && v !== '' ? +v : 1));
const toward = (c, k) => '#' + [1, 3, 5].map((i) => Math.round(255 + (parseInt(c.slice(i, i + 2), 16) - 255) * k).toString(16).padStart(2, '0')).join('');
export const DRINK_WHIPS = { matte: 'Matte', satin: 'Satin', shiny: 'Shiny' };
// A drink's look, each material's colour toned by its strength (colorStrength, rim.strength, strawStrength,
// strawStripeStrength, pickStrength, toyStrength, iceStrength, whipStrength); raw: each colour as chosen, and str:
// its strength, for the maker.
export function drinkLook(d = {}) {
  const L = lookOfDrink(d), K = { ...(DRINK_LOOKS[d.id] || {}), ...(d.look || {}) }, raw = {}, str = {};
  const tone = (key, c, k, set) => { if (!c) return; raw[key] = c; str[key] = strength(k); set(toward(c, str[key])); };
  tone('color', L.color, K.colorStrength, (c) => (L.color = c)); if (L.rim) tone('rim', L.rim.color, K.rim?.strength, (c) => (L.rim.color = c));
  tone('straw', L.straw, K.strawStrength, (c) => (L.straw = c)); tone('strawStripe', L.strawStripe, K.strawStripeStrength, (c) => (L.strawStripe = c));
  tone('pickColor', L.pickColor, K.pickStrength, (c) => (L.pickColor = c)); tone('toyColor', L.toyColor, K.toyStrength, (c) => (L.toyColor = c));
  tone('whipColor', L.whipColor, K.whipStrength, (c) => (L.whipColor = c)); tone('iceColor', L.iceColor, K.iceStrength, (c) => (L.iceColor = c));
  return { ...L, raw, str };
}
function lookOfDrink(d) {
  const K = { ...(DRINK_LOOKS[d.id] || {}), ...(d.look || {}) }, color = d.color || '#ff86ea';
  const pick = (o, k) => (o[k] ? k : null), seeThrough = ['glass', 'diamond', 'glimmering', 'swirling'];
  return { vessel: DRINK_VESSELS[K.vessel] ? K.vessel : 'tumbler', mat: FINISHES[K.mat] || seeThrough.includes(K.mat) ? K.mat : 'glass', color: hex(K.color, '#dff2ff'),
    rim: K.rim && K.rim.on !== false && (K.rim.on || K.rim.mat || K.rim.color) ? { mat: FINISHES[K.rim.mat] || ['glass', 'diamond'].includes(K.rim.mat) ? K.rim.mat : 'metal', color: hex(K.rim.color, '#e8c35a') } : null, crust: pick(DRINK_CRUSTS, K.crust),
    liquid: { mat: DRINK_LIQUIDS[K.liquid?.mat] ? K.liquid.mat : 'liquid', color: hex(K.liquid?.color, color), alpha: Number.isFinite(+K.liquid?.alpha) && K.liquid.alpha !== null && K.liquid.alpha !== '' ? Math.max(0, Math.min(1, +K.liquid.alpha)) : 1, top: K.liquid?.layer !== false && (K.liquid?.top || K.liquid?.layer) ? hex(K.liquid.top, '#ffffff') : null,
      milk: Math.max(0, Math.min(1, +K.liquid?.milk || 0)), milkColor: hex(K.liquid?.milkColor, '#f3e6d2'), // (cream in it: how much, and its colour)
      bottom: K.liquid?.gradient ? hex(K.liquid.bottom, '#2a160c') : null, blend: Math.max(0, Math.min(1, Number.isFinite(+K.liquid?.blend) ? +K.liquid.blend : 0.35)) },
    foam: Math.max(0, Math.min(1, +K.foam || 0)), foamStyle: DRINK_FOAMS[K.foamStyle] ? K.foamStyle : 'bubbles', ice: Math.max(0, Math.min(16, K.ice | 0)), iceColor: K.iceTinted !== false && (K.iceTinted || K.iceColor) ? hex(K.iceColor, '#bfe6ff') : null, inner: K.inner && K.inner.on !== false && (K.inner.on || K.inner.color) ? { color: hex(K.inner.color, '#ff3b6b') } : null, glow: !!K.glow,
    fizz: !!(K.fizz ?? K.bubbles), sparkle: !!K.sparkle, steam: !!K.steam, steamStyle: DRINK_STEAMS[K.steamStyle] ? K.steamStyle : 'steam', steamColor: hex(K.steamColor, K.steamStyle === 'flame' ? '#ff7a1f' : '#ffffff'), steamHeight: Math.max(0.4, Math.min(2, Number.isFinite(+K.steamHeight) && K.steamHeight !== null && K.steamHeight !== '' ? +K.steamHeight : 1)),
    frost: Math.max(0, Math.min(1, +K.frost || 0)), condense: Math.max(0, Math.min(1, +K.condense || 0)), slosh: K.slosh !== false,
    // (how thick a film it leaves on the glass where it has been: a thick drink more, a clear one a little)
    residue: Math.max(0, Math.min(1, K.residue ?? ((+K.foam > 0 || +K.liquid?.milk > 0 || /cream|syrup/.test(K.liquid?.mat || '')) ? 0.6 : 0.3))),
    straw: K.strawOn !== false && (K.strawOn || K.straw) ? hex(K.straw, '#ff5b6e') : null, strawMat: FINISHES[K.strawMat] ? K.strawMat : null, strawStripe: K.strawStripeOn !== false && (K.strawStripeOn || K.strawStripe) ? hex(K.strawStripe, '#ffffff') : null, garnish: pick(DRINK_GARNISHES, K.garnish), garnishColor: hex(K.garnishColor, GARNISH_COLORS[K.garnish] || '#ff5fa8'), ...bitsOf(K),
    crustColor: hex(K.crustColor, CRUST_COLORS[K.crust] || '#ffffff'), art: pick(DRINK_ART, K.art), artColor: hex(K.artColor, '#7a4a2a'), sprinkles: K.sprinkles === 'rainbow' || K.sprinkles === 'one' ? K.sprinkles : null, sprinkleColor: hex(K.sprinkleColor, '#ff5fa8'),
    whip: !!K.whip, whipColor: hex(K.whipColor, '#fffdf6'), whipFinish: DRINK_WHIPS[K.whipFinish] ? K.whipFinish : 'satin', boba: Math.max(0, Math.min(30, K.boba | 0)), bobaColor: hex(K.bobaColor, '#3a2416'), bobaMix: !!K.bobaMix,
    gems: Math.max(0, Math.min(3, K.gems | 0)), gemColor: hex(K.gemColor, '#ffffff'), coins: Math.max(0, Math.min(6, K.coins | 0)), coinColor: hex(K.coinColor, '#e8c35a'), fizzColor: hex(K.fizzColor, '#f6fcff'), foamColor: hex(K.foamColor, '#fffaf0'),
    mark: markOf(K.mark, 'cocktail'), toy: pick(DRINK_TOYS, K.toy), toyColor: hex(K.toyColor, K.toy === 'diver' ? '#c8913a' : K.toy === 'scuba' ? '#ffc21a' : K.toy === 'duck' ? '#ffd23d' : '#ff7a45'),
    toyMat: FINISHES[K.toyMat] || ['glass', 'diamond'].includes(K.toyMat) ? K.toyMat : K.toy === 'diver' ? 'metal' : K.toy === 'duck' ? 'vinyl' : 'plastic' }; // (a toy is moulded of one material, in one colour)
}

// ---------- foil packs ----------
// A foil pack is a sealed pillow of foil, crimped shut at the top and the bottom, with a printed label across its
// front (the set's name and an emblem). Any finish can be the foil, the label and the crimps. A pack's look:
//   mat, color: the wrapper (metal is foil) · print: { pattern (PACK_PATTERNS), colors: [ink, second ink], clear: how
//   much foil shows through the second ink (0 to 1), shine: how metallic the print is (0 to 1) }: printed over the whole
//   front · label: { color }: the band across it · ink: the band's lettering · crimp: { mat, color }
//   (the seals; else as the wrapper) · symbol: { id, color } (id null: none) · wrinkle: how crumpled the foil is
//   (0 to 1) · tear: the colour of the notch you tear it from
const PACK_COLORS = ['#c9d0dc', '#5fa2ff', '#c46cff', '#ffcf5a'];
const PACK_SYMBOLS = ['star4', 'star5', 'star8', 'crown'];
export const PACK_PATTERNS = { burst: 'Sunburst', stripes: 'Stripes', dots: 'Halftone dots', waves: 'Waves', diamonds: 'Diamonds', plain: 'Plain' };
const PACK_PRINTS = [['#2b6cff', '#7fe3ff'], ['#ff3d8b', '#ffd23d'], ['#7b2cff', '#22e0c8'], ['#ff8a00', '#ff2e63']];
const unit = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? Math.max(0, Math.min(1, +v)) : d);
export function packLook(q, P = {}) {
  const L = P.look || {}, i = Math.max(0, Math.min(3, (q || 1) - 1)), mat = FINISHES[L.mat] ? L.mat : 'metal', color = L.color || P.color || PACK_COLORS[i];
  const pr = L.print || {}, inks = PACK_PRINTS[i];
  // (fade, inkFade: the ground and the pattern each run into a second colour across the pack, at angle°; off: none)
  const print = { pattern: PACK_PATTERNS[pr.pattern] ? pr.pattern : 'burst', colors: [pr.colors?.[0] || inks[0], pr.colors?.[1] || inks[1]], clear: unit(pr.clear, 0.45), shine: unit(pr.shine, 0.55),
    fade: pr.fade ? hex(pr.fade, '#000000') : null, inkFade: pr.inkFade ? hex(pr.inkFade, '#ffffff') : null, angle: Number.isFinite(+pr.angle) ? ((+pr.angle % 360) + 360) % 360 : 90 };
  // (the emblem: its colour, how big (0.4 to 2.5 times) and moved how far from over the label (x, y: -1 to 1))
  const sym = L.symbol && 'id' in L.symbol && !L.symbol.id ? null : emblem(L) || { id: PACK_SYMBOLS[i], color: L.ink || color, mat: '' }, num = (v, lo, hi, d) => (Number.isFinite(+v) && v !== '' && v !== null ? Math.max(lo, Math.min(hi, +v)) : d);
  if (sym) Object.assign(sym, { size: num(L.symbol?.size, 0.4, 2.5, 1), x: num(L.symbol?.x, -1, 1, 0), y: num(L.symbol?.y, -1, 1, 0) });
  return { mat, color, print, label: part(L.label, 'paper', '#160f2a'), ink: L.ink || '#ffffff', crimp: part(L.crimp, mat, color),
    symbol: sym,
    font: faceOr(L.font, 'comic'), wrinkle: Math.max(0, Math.min(1, Number.isFinite(+L.wrinkle) ? +L.wrinkle : 0.4)), tear: L.tear || '#ff5f6a', name: P.name || '' };
}
