# Athlete cards

Athlete cards are for collecting: they do nothing at the Sports Book. A set for each season of the leagues, seven
collections in a set (one a sport), each the top performers of its sport that season. They come in Athlete Packs at
the Sports Book and are kept in this browser across runs, like the leagues' records; they take no wallet slot.

| ID | Requirement | Check |
| --- | --- | --- |
| AC-1 | **A set a season.** The leagues' season is the circuit's (a lap of FastCar's tracks, `seasonOf(circuitRound())`). A season's set is made the first time it is asked for, from the top performers then, and kept: it never changes once its cards are about. | Auto |
| AC-2 | **Seven collections**, one for each sport: Prize Packing, Globall, Kickball, DribbleHoops, Grid Iron, FastCar, Beast Racing. Each is the sport's top nine that season: the league sports by their season's numbers (the players the desk calls key players, at most two from one side, so a collection is the league's), FastCar's drivers by wins and podiums, the packers by their record, the runners by wins, places and shows. | Auto |
| AC-3 | **A card**: the athlete full length in action on their own ground, drawn by the sport's own figure in the TV's six tones: a striker's shot, a keeper's dive, a defender's header; a kick; a hooper's jump shot by the stanchion; a quarterback cocked to throw, a receiver up for it, a lineman in his stance; a packer squared up on the mat; a driver on the podium in the suit; a runner at full stretch with its jockey. The sport in a tab, the rank in the corner, the name and side along the foot. Turned over (a click): this season's line where the leagues keep one (Globall, Kickball, DribbleHoops, Grid Iron), else the career (FastCar's starts, wins and podiums; a packer's record and streak; a runner's starts and finishes). | Game |
| AC-4 | **Athlete Packs** at the Sports Book (*Season 1 Athlete Pack · price* by the view buttons): a foil pack of the current season's set, its own colourway each season (`packOf`), torn open as a trick pack is (ui/foilpack.js), five cards inside (`TUNING.athletes.perPack`) fanned out, the chase card at the back, each card new to the collection marked; at `packPrice` by floor (15 / 30 / 60 / 120¢). The top three of each collection come a third as often as the rest (the chase cards). | Auto · Game |
| AC-5 | **The binder**: the Library's *Athletes* tab shows the season's set, each collection with what you have of it (*3 of 9*, *Complete*), every card in its place, an empty sleeve for one not yet pulled, a count on duplicates. | Game |

Code: `js/athletes.js` (the sets, the collection, packs), `js/run.js` (the season, the Book's pack, a card's back),
`js/ui/athletecards.js` (the cards, the pack, the binder). Check: `tests/athletes.mjs`.

Not built yet: earlier seasons' sets in the binder (it shows the current one; the collection keeps every set), a
lifetime line for league players (the leagues keep only this season's numbers, apart from Globall's season before the
House), and trading duplicates.
