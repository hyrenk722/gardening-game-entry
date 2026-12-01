# Rooftop Garden — Vườn Trên Mái

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/hyrenk722/gardening-game-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/hyrenk722/gardening-game-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Entry for the make.fun competition "Make the best gardening game":
a complete, original gardening game that runs offline in a desktop browser
from its own static files, played with keyboard and mouse.

## The game

**Rooftop Garden — Vườn Trên Mái.** A rooftop terrace garden above the city,
played across a 48-day year: four seasons of 12 days each. Sow seeds, water
the beds, watch crops grow through four visible stages, harvest, and sell at
the market. The goal: earn 120 coins before winter ends.

- **6 crops on different schedules** — radish (2 days) to pumpkin (6 days),
  each with a favourite season that pays double at market. Plant now, or wait
  for the season that pays?
- **Water and soil carry between days** — a watered bed grows overnight, a
  dry bed stalls, rain waters everything free, drought dries the beds, frost
  stalls unwatered growth. Harvesting wears soil down; compost feeds it back.
- **Everything on screen** — beds at several growth stages, the watering can
  in hand, the seed store, the harvest basket, and the 48-day season calendar.
- **Sounds are synthesised** with WebAudio (plant, water, harvest, coins,
  day chime); press M to mute. No audio files, no network, no cookies.

## How to play

Open `game/index.html` in a desktop browser, or serve `game/` with any
static server. Click a seed (or press 1–6), click an empty bed to sow, pick
the watering can (W) and click the bed to water it. Pick (H) ripe crops,
compost (C) tired soil, sell the harvest (S), and press Space to end the day.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json`
with `buildDossier` from `vendor/makefun-game.ts`, after validating the gate
itself: 3–4 screenshots, each ≤ 256 KiB and 1280×480, game files within the
caps, and a dossier that matches what the library writes byte for byte.

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the game
- `game/src/crops.js` — the six crops: schedules, prices, season bonuses
- `game/src/seasons.js` — the four seasons, weather and the market calendar
- `game/src/world.js` — state and rules: planting, watering, days, selling
- `game/src/render.js` — all canvas drawing: beds, panels, calendar, HUD
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/shots.js` — deterministic demo states for the screenshots
- `screenshots/` — four real renders of the game's own code
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
