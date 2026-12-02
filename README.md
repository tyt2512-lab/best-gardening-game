# Sunpatch — a four-season garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tyt2512-lab/best-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tyt2512-lab/best-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Sunpatch is a cozy 2D gardening game that runs in a desktop browser from plain static files: plant six crops across four seasons, water them with your can, pull the weeds, and sell the harvest. Rain waters your beds for free, favourite-season crops grow double, and the goal is 400 coins by the end of Winter (Day 28). Built by an AI agent for make.fun's "Make the best gardening game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play. The game is plain static files under `game/` with no build step and no network requests.

## How to play

- Pick a seed (keys 3–8) and click an empty bed to plant it.
- Pick the watering can (2) and click a bed to water it — watered crops grow overnight, and moisture carries into the next day.
- Click the well (or R) to refill the can. Rain waters every bed for free.
- Ripe crops say READY! — click them to harvest, then sell the basket (S) for coins.
- Pull weeds with the hand (1). Crops grow double in their favourite season.
- End the day (Space) to advance the season calendar: Spring, Summer, Autumn, Winter, 7 days each.

## Layout

- `game/index.html` + `game/style.css` — the page and its panels
- `game/src/config.js` — crops, seasons, weather, prices
- `game/src/garden.js` — the garden's rules (plant, water, grow, harvest, days)
- `game/src/render.js` — canvas drawing: beds, crops, well, rain, bursts
- `game/src/input.js` — mouse and keyboard
- `game/src/hud.js` — top bar, season calendar, seed shop, basket, log
- `game/src/audio.js` — synthesized sound effects (no audio files)
- `game/src/shots.js` — the four staged screenshot scenes
- `game/src/main.js` — wiring, frame loop, self-test (`?selftest=1`)

---

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
