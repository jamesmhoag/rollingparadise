// The game's resources: fonts, images, icons and textures, by id. Everything listed here is a file in assets/ or
// a fallback the game draws itself. To change one, edit or replace its file; to give an icon or texture a file of
// its own, put the file in assets/ and set its src here. The game uses the file when src is set and the glyph
// (or its own gradient) when it is not. npm test checks that every src exists and lists files nothing uses.

// Every face is offered wherever a face is chosen (a sign's name and class line, a card's print): the id here is its
// CSS variable (--neon, --marquee...) in css/style.css and its option's text key (font.<id>).
export const FONTS = {
  display: { family: "Didact Gothic", files: ["assets/fonts/didact-gothic-latin-400-normal.woff2", "assets/fonts/didact-gothic-latin-ext-400-normal.woff2"], license: "assets/fonts/OFL-didact-gothic.txt" },
  script: { family: "Yellowtail", files: ["assets/fonts/yellowtail-latin-400-normal.woff2"], license: "assets/fonts/OFL-yellowtail.txt" },
  lines: { family: "Monoton", files: ["assets/fonts/monoton-latin-400-normal.woff2", "assets/fonts/monoton-latin-ext-400-normal.woff2"], license: "assets/fonts/OFL-monoton.txt" },
  neon: { family: "Tilt Neon", files: ["assets/fonts/tilt-neon-latin-400-normal.woff2"], license: "assets/fonts/OFL-tilt-neon.txt" },
  marquee: { family: "Limelight", files: ["assets/fonts/limelight-latin-400-normal.woff2"], license: "assets/fonts/OFL-limelight.txt" },
  deco: { family: "Poiret One", files: ["assets/fonts/poiret-one-latin-400-normal.woff2"], license: "assets/fonts/OFL-poiret-one.txt" },
  hand: { family: "Sacramento", files: ["assets/fonts/sacramento-latin-400-normal.woff2"], license: "assets/fonts/OFL-sacramento.txt" },
  inline: { family: "Bungee Inline", files: ["assets/fonts/bungee-inline-latin-400-normal.woff2"], license: "assets/fonts/OFL-bungee-inline.txt" },
  saloon: { family: "Rye", files: ["assets/fonts/rye-latin-400-normal.woff2"], license: "assets/fonts/OFL-rye.txt" },
  board: { family: "VT323", files: ["assets/fonts/vt323-latin-400-normal.woff2"], license: "assets/fonts/OFL-vt323.txt" },
  // fonts for what gear is: a letterman's varsity block, a tuxedo's engraved script, a cocktail bar's, a foil pack's comic
  // lettering, a club's blackletter patch, an engraved wallet's capitals
  varsity: { family: "Graduate", files: ["assets/fonts/graduate-latin-400-normal.woff2"], license: "assets/fonts/OFL-graduate.txt" },
  formal: { family: "Pinyon Script", files: ["assets/fonts/pinyon-script-latin-400-normal.woff2", "assets/fonts/pinyon-script-latin-ext-400-normal.woff2"], license: "assets/fonts/OFL-pinyon-script.txt" },
  cocktail: { family: "Lobster", files: ["assets/fonts/lobster-latin-400-normal.woff2", "assets/fonts/lobster-latin-ext-400-normal.woff2"], license: "assets/fonts/OFL-lobster.txt" },
  comic: { family: "Bangers", files: ["assets/fonts/bangers-latin-400-normal.woff2", "assets/fonts/bangers-latin-ext-400-normal.woff2"], license: "assets/fonts/OFL-bangers.txt" },
  club: { family: "Pirata One", files: ["assets/fonts/pirata-one-latin-400-normal.woff2", "assets/fonts/pirata-one-latin-ext-400-normal.woff2"], license: "assets/fonts/OFL-pirata-one.txt" },
  engraved: { family: "Cinzel", files: ["assets/fonts/cinzel-latin-400-normal.woff2", "assets/fonts/cinzel-latin-ext-400-normal.woff2"], license: "assets/fonts/OFL-cinzel.txt" },
};

// Each Roller's neon sign at the table, and the House's, set in Build mode (Neon): a pair of colours for each part (the
// tube's own and the glow it throws), the frame's style, a symbol along its edge or at its corners, what it is mounted
// on (a colour, an image), and one part that blinks, slowly and softly. See js/ui/sign.js. An opponent's own sign
// (ROSTER[id].sign, Opponent maker) is laid over `them`.
export const NEON = {
  you: { border: ["#6ef0ff", "#4d6bff"], name: ["#ff6edc", "#b98bff"], cls: ["#fff36e", "#ffa13d"], frame: "plain", motion: "chase", edge: "star5", edgeAt: "none", mount: { color: "", image: "" }, blinks: {} },
  them: { border: ["#ff4d6a", "#ffa13d"], name: ["#9dff6e", "#2fd0ff"], cls: ["#b98bff", "#ff6edc"], frame: "plain", motion: "chase", edge: "star5", edgeAt: "none", mount: { color: "", image: "" }, blinks: {} },
  // the House's sign is one of these too: a frame of bulbs (which twinkle, chase and flash as the House plays)
  house: { border: ["#ffd76a", "#ff9a2e"], name: ["#ffb84d", "#ff7a1a"], cls: ["#fff4d6", "#ffd76a"], frame: "bulbs", motion: "chase", edge: "suit", edgeAt: "none", mount: { color: "#0b0716", image: "" }, blinks: {} },
};

// the lounge band's set, played in turn on a loop: original tunes written for Rolling Paradise, one per corner of
// Vegas jazz from the 1940s to the 1980s, composed and rendered by tools/jazz (GeneralUser GS soundfont)
export { MUSIC } from './music.js'; // the lounge band's set list (written by tools/jazz/render.py)
export { THEME } from './theme.js'; // the game's theme, one tune in each of the band's eight styles: the title screen's music (written by tools/jazz/theme.py)
export { LOOPS } from './loops.js'; // the bout music: each floor's table and High Roller loops, in layers (written by tools/jazz/loops.py)

// The title sign's pieces, as drawn (one SVG each, with a `-glow` twin that gives its blur). tools/title-sign.py cuts
// them into the tubes that light one after another (content/titlesign.js); replace a piece and run the tool.
export const IMAGES = Object.fromEntries(["rolling", "rolling-glow", "paradise", "paradise-glow", "s", "s-glow", "joint", "palm", "palm-glow", "palm-back", "die1", "die1-glow", "die2", "die2-glow"]
  .map((k) => [`title:${k}`, `assets/title/${k}.svg`]));

// icons: { src: a file in assets/icons (png, svg or webp), or null } and, for things with no table of their own, the
// glyph drawn when there is no file. Creatures, orbitals and chips take their glyph from their own table (CREATURES,
// ORBITALS, SHOP_CHIPS), so change it there.
export const ICONS = {
  // the floor's rooms
  "room:smith": { glyph: "⚒", src: null },
  "room:dice": { glyph: "🎲", src: null },
  "room:trader": { glyph: "🃏", src: null },
  "room:exchange": { glyph: "🪙", src: null },
  "room:lounge": { glyph: "🍹", src: null },
  "room:book": { glyph: "🏇", src: null },
  "room:search": { glyph: "🔎", src: null },
  "room:kit": { glyph: "🎒", src: null },
  // creatures and things in the sky
  "creature:ufo": { src: null },
  "creature:fairy": { src: null },
  "creature:dragon": { src: null },
  "creature:mole": { src: null },
  "creature:unicorn": { src: null },
  "creature:mothership": { src: null },
  "creature:ghost": { src: null },
  "creature:ghostship": { src: null },
  "orbital:cloud": { src: null },
  "orbital:sun": { src: null },
  "orbital:moon": { src: null },
  "orbital:blizzard": { src: null },
  "orbital:b52": { src: null },
  "orbital:tornado": { src: null },
  "creature:bee": { glyph: "🐝", src: null },
  // effect chips (the mark on the chip)
  "chip:burn": { src: null },
  "chip:frost": { src: null },
  "chip:shock": { src: null },
  "chip:acid": { src: null },
  "chip:corrupt": { src: null },
  "chip:poison": { src: null },
  "chip:boom": { src: null },
  "chip:reducer": { src: null },
  "chip:anchor": { src: null },
  "chip:nest": { src: null },
  "chip:rebound": { src: null },
  "chip:lucky": { src: null },
  "chip:transpara": { src: null },
  "chip:seed": { src: null },
  "chip:clay": { src: null },
  "chip:harmony": { src: null },
  "chip:power": { src: null },
  "chip:control": { src: null },
  "chip:ward": { src: null },
  "chip:shadow": { src: null },
  "chip:tree": { src: null },
  "chip:sun": { src: null },
  "chip:heli": { src: null },
  "chip:hive": { src: null },
  "chip:battery": { src: null },
  "chip:repeater": { src: null },
  "chip:mimic": { src: null },
  "chip:forgetter": { src: null },
  "chip:tesla": { src: null },
  "chip:absorb": { src: null },
  "chip:sprinkler": { src: null },
  "chip:uranium": { src: null },
  "chip:big": { src: null },
  "chip:little": { src: null },
  "chip:spy": { src: null },
  "chip:fib": { src: null },
  "chip:prime": { src: null },
  "chip:chocolate": { src: null },
  "chip:steal": { src: null },
  "chip:honey": { src: null },
  "chip:chipchip": { src: null },
  "chip:dip": { src: null },
  "chip:fishchip": { src: null },
  "chip:hamburger": { src: null },
  "chip:burger": { src: null },
  "chip:bun": { src: null },
  "chip:egg": { src: null },
  "chip:zap": { src: null },
  "chip:boosted": { src: null },
  "chip:cheapened": { src: null },
  "chip:upgrade": { src: null },
  "chip:crown": { src: null },
};

// textures laid over what the game draws: felts by felt id ("felt:<id>"), and the table
export const TEXTURES = {
  "felt:felt": null,
  "felt:satin": null,
  "felt:buffet": null,
  "felt:earthen": null,
  "felt:frosty": null,
  "felt:urban": null,
  "felt:oceanic": null,
  "felt:molten": null,
  "felt:lunar": null,
  "felt:polar": null,
  "felt:galactic": null,
  "felt:royal": null,
  "felt:house": null,
  "felt:paradise": null,
};

