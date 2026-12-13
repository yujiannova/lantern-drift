# Lantern Drift 引灯

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/yujiannova/lantern-drift/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/yujiannova/lantern-drift/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Entry for [Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200) on make.fun.

A maze in the bamboo mist. Carry your lantern through stone paths and bamboo
hedges to the glowing pavilion, gathering fireflies on the way. The mist hides
what you have not walked; the map in the corner fills in as you explore, and
every run is timed and counted — time, steps and fireflies stay on screen.

## Play

Serve `game/` with any static file server and open `index.html` in a desktop
browser. No network requests, no build step.

- WASD or arrow keys to walk
- Click a path to stroll there
- R restarts the maze, N deals a new one, M mutes the plucked strings
- Three levels: Bamboo Gate, Stone Steps, Cloud Terrace

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.
