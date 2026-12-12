# Lantern Deep

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Johnleys1/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Johnleys1/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A lantern-lit explorer crosses a flooded stone labyrinth in search of the
golden gate. Every depth is a fresh seeded maze: collect **3 brass keys**
to unlock the EXIT, then descend. Three depths — each bigger, loopier and
hungrier for lantern oil — stand between you and the way out.

## How it plays

- **Procedural mazes** (recursive backtracker + carved loops) across
  3 depths: 15×11, 19×13 and 23×15 cells, each with its own palette of
  night-blue stone, moss, floodwater puddles and wall torches.
- **Smooth movement** with wall sliding, a walk cycle and a warm lantern
  glow that shrinks as your oil burns down.
- **A map that fills in as you walk** — unexplored cells stay dark,
  seen keys and the golden gate get marked, chalk marks show on both
  the world and the map.
- **A timed, counted run**: clock, step counter, key count, depth and
  the lantern-oil bar are always on the HUD.
- **Wrong turns cost oil.** Oil drains with time; bottles hidden in the
  maze refill it. Run dry and the lantern dies.
- **Route tools**: click the floor near you to leave (or rub out) chalk
  marks, and spend up to 3 compass pulses per depth (Space) for a brief
  needle toward the nearest key or the open gate.
- Synthesised WebAudio sounds and ambience — no audio files, no network,
  no libraries. Canvas 2D and plain JS modules only.

## Controls

| Action | Input |
| --- | --- |
| Move | WASD or arrow keys |
| Chalk mark / erase | Click floor near the explorer |
| Compass pulse | Space |
| Pause | P or Esc |
| Restart run | R |
| Mute | M |
| Start / play again | Enter or the on-screen button |

## Run it

Serve the `game/` folder with any static file server and open it, e.g.:

```sh
cd game
python3 -m http.server 8000
# then visit the local address it prints
```

Add `?seed=7` for a reproducible maze, `?shot=play|menu|deep|win` for the
staged screenshot states, or `?autotest=1` for the logic self-test.

## Hand-in

`main.ts` is a Node 22 standard-library program. Run it from anywhere:

```sh
MAKEFUN_OUTPUT_DIR=/path/to/output node main.ts
```

It copies `game/` and `screenshots/` (resolved from its own location)
into the output directory and writes `dossier.json` there via the
vendored `buildDossier` helper in `vendor/makefun-game.ts`.

Entered on make.fun — https://make.fun/?ref=2vn3gr8z
