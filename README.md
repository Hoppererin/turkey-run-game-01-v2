[![Bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/Hoppererin/turkey-run-game-01-v2/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/Hoppererin/turkey-run-game-01-v2/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Turkey Run — The Great Escape (v2)

Thanksgiving is coming, and you are the dinner. Run the farmyard, slip through the
barn, survive the kitchen — and reach the forest gate before the farmer serves you up.

A complete 2D canvas runner. Everything is drawn and synthesized in code: no image,
font or sound files, no network requests. Open `game/index.html` in a desktop browser
and play.

## How to play

| Key | Action |
| --- | --- |
| Space / ↑ / W | Jump (press again mid-air for a double jump) |
| ↓ / S | Slide — and hide inside a haystack or cupboard |
| P | Pause |
| M | Sound on / off |
| R | Restart |
| F | Fullscreen |
| Mouse / touch | Click or tap to jump |

## The run

Three stages, each harder than the last:

1. **Farmyard (dawn)** — fences, hay bales, rolling pumpkins, puddles. Corn everywhere.
2. **The Barn (dusk)** — crates, pitchforks, swinging lanterns (slide under them),
   rolling barrels. The farmer starts to suspect.
3. **The Kitchen (night)** — the oven is already hot, carving knives swing from the
   ceiling, pots steam, rolling pins fly. Reach the forest gate at 1,400 m to escape.

## The farmer

He patrols behind you. Make noise — stumble on an obstacle — and his suspicion meter
fills; when it tops out he chases you down. Outrun him or dive into a haystack: while
you are hidden he loses your trail and searches where he last saw you. If he gets
close while you are slow, he telegraphs a lunge — jump clear or lose a life.

## Pickups

- **Corn** +10 — the staple. Chains build your combo multiplier (up to x5).
- **Golden feather** +50 — high up, worth a double jump.
- **Pumpkin pie** +1 life (max 3).
- **Chili** — spicy speed for 3 seconds.
- **Shield** — blocks one hit.

Score comes from distance (1 point per metre), pickups, stage-clear bonuses (+250)
and the escape bonus (+1,000). Your best score is kept in the browser.

## Sound

A jaunty WebAudio folk loop and synthesized effects (jump, pickup, alarm, fanfare).
Nothing is downloaded; the music starts on your first key press or click.

## Files

```
game/
  index.html        page shell + canvas
  src/
    config.js       tuning numbers and the three stage definitions
    random.js       deterministic RNG
    audio.js        WebAudio music loop and all sound effects
    input.js        keyboard / mouse / touch, jump buffering, coyote time
    turkey.js       the player: physics, double jump, slide, hiding
    farmer.js       the farmer AI: patrol, chase, search, lunge
    world.js        the scrolling world: stages, spawns, collisions
    render.js       every pixel: parallax, sprites, HUD, screens
    shots.js        staged scenes for screenshots (?shot=title|play|kitchen|caught|escaped)
    main.js         game loop, state machine, score, test hooks
```

`window.render_game_to_text()` reports the live game state as JSON and
`window.advanceTime(ms)` steps the simulation — both exist for automated testing.

## Run it locally

```sh
# any static server, e.g.:
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

## License

MIT — see `LICENSE`.
