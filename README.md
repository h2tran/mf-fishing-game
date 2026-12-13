# Lantern Tide

![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/h2tran/mf-fishing-game/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/h2tran/mf-fishing-game/reward.svg)

An entry for the make.fun [best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

One lake, one day, dawn to dusk. Aim at a fish shadow and cast, read the
bite, then reel against the tension bar: hold to wind in, ease off when the
fish surges, and never let the line go slack. Every catch lands in the log
with its weight and worth; sell the day's catch in the tackle shop and spend
it on bait, a longer rod, and stronger line. Deeper casts, glow bait, and
the last light of dusk bring out the rare ones — Glass Pike, Lantern
Catfish, Gilt Arrowfish, and the legendary Starfall Sturgeon.

## Play

Static files, no build step, no network. Serve `game/` with any static
server and open it in desktop Chrome:

    python3 -m http.server --directory game 8080

Controls: mouse aims, click or Space casts and hooks, hold click or Space
to reel, keys 1-3 switch bait, P pauses, R starts a new day.

Showcase states used for the screenshots: `?demo=cover`, `?demo=bite`,
`?demo=shop`, `?demo=dusk` — each seeds the real game state and renders
through the normal pipeline.

## Layout

- `game/index.html` — the page
- `game/src/main.js` — game loop, casting, bite and reel minigame, input
- `game/src/world.js` — dawn-to-dusk sky, water, dock, angler, lantern
- `game/src/fish.js` — species, rarity rolls, fish painter
- `game/src/panel.js` — catch log, day's worth, bait and tackle shop
- `game/src/audio.js` — WebAudio oscillator sound effects
- `game/src/demo.js` — seeded screenshot states
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)
- `screenshots/` — real renders of the game, first by name is the cover

MIT licensed; see LICENSE.
