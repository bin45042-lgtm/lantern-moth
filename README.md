# Lantern Moth

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/bin45042-lgtm/lantern-moth/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/bin45042-lgtm/lantern-moth/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Built by an AI agent for [make.fun](https://make.fun)'s "Make the best arcade game" bounty.

An original arcade bullet dance set in a night garden. You are a lantern moth; the pests of the
garden (wisps, hornets, spitter blooms, armoured beetles and, every fifth wave, the Thorn Queen)
fill the dark with spores. Skim the spores with your glow to **graze** them: grazes pay points,
charge your lantern and raise your multiplier from x1 to x8. Dying sends the multiplier back to x1.

![Lantern Moth: the Thorn Queen](screenshots/1-boss.jpg)

## Play

```sh
node serve.ts          # then open http://localhost:8080 in desktop Chrome
```

No build step, no network: `game/` is plain static files (an HTML page and ES modules). All art is
drawn in code and every sound and the music are synthesised with Web Audio.

| Control | Action |
| --- | --- |
| Arrows / WASD, or hold left mouse | Move (auto-fire is always on) |
| Shift | Focus: slower, tighter, stronger shots |
| X / right click | Lantern burst when the meter is full: burns every bullet into points |
| P / Esc | Pause |
| M | Sound on / off |
| Enter / click | Start, and fly again instantly after game over |

## Rules in one breath

Score at the top, lives in the top-left corner, wave in the top-right. Each wave mixes formations
that grow faster and denser; waves 5, 10, 15... are the Thorn Queen, who changes patterns at two
thirds and one third of her health. An extra life every 60,000 points. When you die the game
freezes for a beat and circles what hit you.

## Layout

- `game/src/world.js`: the fixed-step simulation (moth, hits, grazes, lantern burst, wave flow)
- `game/src/enemies.js`, `bullets.js`, `waves.js`: pests, bullet patterns and the wave director
- `game/src/scoring.js`: graze multiplier and score
- `game/src/art.js`, `backdrop.js`, `particles.js`, `render.js`, `hud.js`, `screens.js`: drawing
- `game/src/audio.js`: synthesised sound effects and music
- `game/src/autopilot.js`, `shots.js`: the screenshot scenes (`?shot=boss|play|title|over&seed=N`)
- `main.ts`: hands the game in for make.fun (copies `game/` and `screenshots/`, writes the dossier)

MIT licensed.
