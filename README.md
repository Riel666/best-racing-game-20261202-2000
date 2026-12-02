# Ember Ridge GP

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Riel666/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Riel666/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)


A 3-lap top-down arcade racer for make.fun's **best racing game** bounty — one
closed loop, four cars, keyboard driving, no build step and no network.

## Play

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome (or `node serve.ts`, then http://localhost:8080):

- **↑ / W** accelerate, **↓ / S** brake & reverse, **← → / A D** steer
- **Enter** start the race, **R** restart

Beat three AI rivals — Vesper, Juno and Orin — over 3 laps of the Ember Ridge
circuit. Corners reward braking early: the hairpin and the final chicane bite.
The HUD shows the lap counter, your position, the race timer, your best lap,
a live speed readout and a minimap. Drift through a corner fast enough and
you leave skid marks.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — track shape, car and race constants
- `game/src/track.js` — the closed-loop spline and progress lookup
- `game/src/world.js` — car physics, AI drivers, laps and positions
- `game/src/render.js` — canvas drawing: track, cars, HUD, minimap, screens
- `game/src/input.js` — keyboard input
- `game/src/audio.js` — WebAudio engine hum and beeps (no audio files)
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|end`)
- `game/src/main.js` — the loop and the screens
- `main.ts` — the make.fun hand-in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json`
- `screenshots/` — three real renders of the game in headless Chromium

## License

MIT — see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=nrw7bbqr&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
