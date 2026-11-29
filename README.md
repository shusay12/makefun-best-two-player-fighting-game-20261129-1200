# Ember Clash — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/shusay12/makefun-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/shusay12/makefun-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Kira the Ember Fox vs Rook the Iron Golem in a sunset arena. Two fighters on
one screen, health bars, a 60-second round timer, round pips, a meter that
builds as you fight — first to 2 rounds takes the match.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play in a desktop browser. No network requests,
no libraries: vanilla canvas + WebAudio synth sounds.

| | Move | Jump | Block | Jab | Heavy | Special (30 meter) |
|---|---|---|---|---|---|---|
| **Player 1 — Kira** | A / D | W | S | F | G | H |
| **Player 2 — Rook** | ← / → | ↑ | ↓ | , | . | / |

The mouse works too: click the on-screen JAB / HEAVY / BURST pads, or click
to start and rematch. P pauses, M mutes.

## The moves

- **Jab** — fast, short reach, 6–7 damage. Poke and build meter.
- **Heavy** — long reach, slow recovery, 12–16 damage with big knockback.
  Whiff it and you are open.
- **Ember Burst** — a projectile that crosses the whole stage (10–12 damage,
  costs 30 meter). Rook's burst is a flying iron shard.
- **Block** — hold to guard; blocked hits chip for 1 and build no meter.

Kira is faster with a quicker jab; Rook is slower, hits harder, and takes
less knockback. Hits freeze the action for a few frames (hitstop), sparks fly,
and damage numbers float up.

## Files

- `game/index.html` — the page; `game/src/main.js` — boot + loop
- `game/src/world.js` — the fight simulation (moves, rounds, timer)
- `game/src/fighters.js` — Kira and Rook, the original characters
- `game/src/render.js` — canvas drawing: arena, fighters, HUD, screens
- `game/src/input.js` — keyboard + mouse pads for both players
- `game/src/audio.js` — synthesised hit / block / special / KO sounds
- `game/src/shots.js` — the four staged screenshot scenes
- `game/src/config.js`, `game/src/random.js` — tuning, seeded RNG
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `screenshots/` — 4 real renders of the game's own code

Built for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
"Make the best two-player fighting game" ($100, 50 paid places, ends
2026-11-30T12:00:00Z). Original characters, art, sounds and names — nothing
copied from a commercial game.
