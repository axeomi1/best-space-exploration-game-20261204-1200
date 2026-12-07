# Starward Survey

[![Competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/axeomi1/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/axeomi1/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An original space exploration game for the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## The game

You hold a survey charter for the **Aurel Reach**: one star, seven worlds,
two derelict stations, three anomalies that should not exist, and rock
belts in between. Pilot the survey skiff with thrust and drift, hold a
scan channel open beside each site to log it, and gather **120 survey
data** before your fuel runs dry. Aurel's heat ring cooks a careless
hull, the belts scrape a fast one, and the far sites are worth the long
burn — every discovery lands in the survey log.

- **W / ↑** thrust · **A D / ← →** steer · **hold E / Space / mouse** to scan
- **M** opens the star chart · the Reach map sits under the log
- Fuel caches drift in the belts; dead stations still hold a charge

## Layout

- `game/` — the playable game: plain static files, no build step, no network. Open `game/index.html` in a desktop browser, or run `node serve.ts` and visit http://localhost:8080
- `game/src/` — one file per job: `world.js` builds the system, `ship.js` flies it, `scan.js` runs the survey channel, `render.js` draws the world, `hud.js` draws the instruments, `audio.js` synthesizes the sounds, `shots.js` poses the screenshot scenes
- `screenshots/` — four renders of the game itself, posed with `shots.json`
- `main.ts` — the hand-in program (Node 22): writes `game/` and `screenshots/` to the output folder and builds `dossier.json` with the vendored library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
