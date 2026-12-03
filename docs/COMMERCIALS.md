# The House's commercials and brands

Every shop on the floor, the hotel and the casino is a brand with a logo of its own (`js/content/brands.js`): an
emblem drawn as neon tubes and two words, each in one of the game's faces, with a small line under them. The one spec
is drawn two ways (`js/ui/brand.js`):

- **The neon sign** (`brandSign`): over each shop's room on the floor and atop its panel (and the Gift Shop's page):
  a halo, the tube and its hot core, one part flickering now and then. No motion for players who ask for less.
- **On the TV** (`brandPixels`, `fontPixels`): the same faces and emblem rasterised at the TV's 160×120 and read
  back in its six tones, for the commercials' end cards and titles. Headless (the checks) the 3×5 font stands in.

## The spots

There are thirteen spots. A commercial break is the card, then three spots of `AD_EACH` (12) seconds each (`js/sport/packing.js`). Each spot
(`js/ui/channels/ads.js`) is a list of shots cut together (cut, flash, whip pan, iris, zoom punch, glitch, slide,
fade), with slammed titles, bursts, lower thirds, shimmer and sparkles (`js/ui/channels/adkit.js`), ending on the
brand's logo and its line. They are made from the game's own things. The drinks, the dice and the foil packs are filmed, not drawn: the very bodies the game shows (packs torn open with their own tear, as the game opens them), and the trick cards as cards
(gear3d's models, in the renderer's room and light) are placed on a bar top and shot through a camera
(`js/ui/channels/filmed.js`, `filmGroups` in `js/ui/dice3d.js`), and the picture is put through the TV: brought down
to 160×120 and read in its six tones, dithered. Until a body is made its shot shows its set alone.

| # | Brand | What it shows |
| --- | --- | --- |
| 0 | The Lounge | the lounge, the games on its TVs over the bar, a round slid along it; the finest selection going round, each named; a pour; the Paradise Special dressed over the top (umbrella, cherries, sugar rim, starfish); the Royal Blend alight; Diamond Drop |
| 1 | Diesmith Foundry | the foundry lit by its molten pool; the game's dice (d20, d6, d12, d8) dropped in, sinking; the pour; the cast slammed shut; a sparkling super d20 spinning faster and faster |
| 2 | Chip Exchange | through towers of chips; close on a stack; chips raining onto the stacks; one spinning down; the tiers' board |
| 3 | Trick Trader | one trick short of a perfect book: your book open, every slot filled but one; a pack torn open, not it; one more pack, and one more; the Royal set, and there it is; into the book, perfect |
| 4 | Dice Shop | a glass d20 tumbling; forty of every shape (d4 to d20) poured out; the shelves, every shape in every finish; boxcars |
| 5 | Coat Check | every coat in the House out for a turn: a conga line stepping round in a wave, close as they pass, an endless rail with the camera running along it (each swinging as it is passed), dropped one after another into a pile |
| 6 | Gift Shop: jackets | every cut its own shot: the blazer turning, the long coat from hem to collar, the bomber spun, the parka in a gust, the tuxedo in a spotlight, the Regal crowned |
| 7 | Dodgy Corner | rain on the corner; a torch finding what was dropped; a closer look; snapped |
| 8 | Royal Paradise | the getaway, on FastCar's country with no road in it (`landscape` in `js/ui/channels/fastcar.js`): the Paradise coast from the air; down on the beach at sunrise; Neon's streets in depth with the tram running through them; the pines by Lakeside's lake; the Canyon desert at sundown; the Sunset bay going into night, booked |
| 9 | Penthouse Suite | the lift going up; the doors on the skyline; a toast; the key; fireworks |
| 10 | Sports Book | a coin turning over; gold raining and stacking over Globall; cut to Kickball, DribbleHoops and Prize Packing; towers of coins; the board |
| 12 | Gift Shop: wallets | the wall of them lighting up; every kind its own shot: a billfold opening like a book, duct tape over the seam popping, a diamond clip turning, a chained snap swinging, a zip glowing, the Royal Luxury opened |
| 11 | Paradise Casino | the whole House cut to a beat (roll, stack, sip, rip, bet, win), then the sign |

The sports behind the Sports Book's and the hotel's spots are moments of the sports' own broadcasts, built the first
time a break comes on. The TV lab (`tv.html`, **Commercials**) plays every spot in turn.

## Filmed, and in each spot's own voice

The drinks, dice, foil packs, tricks, coats and wallets are the game's own bodies, filmed: the coats' cloth swings with
how the shot moves them (a step, a push, a gust, a fall: `sway`), the wallets open (`pose`), their chains and pulls hang.
Each spot's words are set in a face that suits its tone (`VOICE` in `js/ui/channels/ads.js`): the Lounge a cocktail
script, the Diesmith engraved capitals, the Exchange a deco marquee, the Trick Trader's quiet story thin deco, the Dice
Shop loud inline, the Coat Check deco, the jackets a fashion script, the wallets engraved, Dodgy Corner blackletter, the
hotel a holiday script, the Penthouse formal, the Book varsity, the Casino the marquee.
