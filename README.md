[![Vela Drift](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/donatfarm01/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/donatfarm01/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Vela Drift — Survey of the Kestrel Reach

A complete, original space exploration game that plays offline in a desktop
browser from static files. Fly the survey skiff *Lantern* across the Kestrel
Reach, scan unknown signals, survey eight sites, mind your fuel, and keep
clear of the Maw — all before the ten-minute mission clock runs out.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
HTTP server). No network request is made; every script, sound and pixel is a
file under `game/` or synthesized in code.

- **WASD / arrow keys** — thrust (the skiff drifts; plan your burns)
- **Space** — scan pulse, reveals unknown signals within range
- **E (hold) or hold mouse** — survey a revealed site inside its ring
- **Click a revealed site** — autopilot flies you there
- **P** — pause · **M** — mute · **R** — rescue tug when stranded, restart when over

Surveys pay credits; the rare Beacon of the First Cartographers pays extra.
Fuel burns on thrust and scan, refuel at Lantern Anchorage. Asteroids damage
the hull, the Maw drags you in, and the clock decides the mission.

## Files

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with `buildDossier` from
  `vendor/makefun-game.ts` (Node 22, standard library only).
- `game/` — the game: `index.html` plus `src/` modules, one job each
  (`config`, `random`, `world`, `ship`, `input`, `audio`, `log`, `render`,
  `main`). Sounds are synthesized with WebAudio; art is drawn on canvas.
- `screenshots/` — four real renders of the game in desktop Chrome.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

## Build the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
