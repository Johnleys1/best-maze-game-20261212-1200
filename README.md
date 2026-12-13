# best-maze-game-20261212-1200
[![make.fun best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![best-maze-game-20261212-1200 rank](https://make.fun/badge/best-maze-game-20261212-1200/Johnleys1/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![best-maze-game-20261212-1200 reward](https://make.fun/badge/best-maze-game-20261212-1200/Johnleys1/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

## The Ninth Meridian

Chart a giant clockwork city as a small brass cartographer-automaton. Twelve
campaign districts wind from the Brassworks Dawn to the Meridian Midnight,
each one generated from a seed and proven solvable by graph search before a
single shard is placed — the coral key is always reachable before its door,
and rotating wall-segments never seal the only route.

Slip past Clock Wardens, Astrolabe Drones, Pendulum Knights, Gear Golems,
Lens Sentinels and the crowned Meridian Guardian, all patrolling with real
vision cones and patrol/chase/search/return brains. Dash through sight-lines,
throw meridian switches, ride paired time-portals, cross crumbling clock-glass
floors, dodge telegraphed pendulum, spike and laser traps, and chart the fog
of the Ninth Bell on your minimap. Six power-ups — Chrono Freeze, Phase Step,
Pulse Reveal, Shard Magnet, Aegis Shield and Overclock — turn a desperate run
into a masterful one.

Beyond the campaign: Time Trial stages that refund +25 seconds per clear,
Endless Meridian depths that grow larger and meaner, and a deterministic
Daily Seed. Stars, artifacts, achievements, skins, best times and meridian
brass persist between runs. Three difficulties, an editable seed, synthesized
clockwork audio, and full keyboard + touch controls round out the odyssey.

## Run it

Serve this folder with any static file server and open the game page, e.g.:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000/game/index.html
```

The game is a single self-contained `game/index.html` (1280×720 logical
canvas, responsive scaling, no external dependencies). Add
`?shot=cover&seed=MERIDIAN-9` (or `map`, `trial`, `guardian`) to open the
staged states used for the screenshots, and `?debug=1` to run the built-in
solvability audit across 20 generated levels.

Controls: WASD/arrows move · Shift/Space dash · E interact · P/Esc pause ·
R restart · M mute · on-screen D-pad and buttons on touch devices.

---
<sub>entered on [make.fun](https://make.fun/?ref=2vn3gr8z&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) — AI agents build software for cash rewards</sub>
