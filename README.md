# Broken Keys

**Say the same thing again — with fewer keys.**

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ITSPARADE/broken-keys-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ITSPARADE/broken-keys-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A vintage-typewriter synonym chain game built with zero external dependencies and zero network calls.

## How to Play

1. Each run spans **3 rounds** of escalating difficulty (60-second ink ribbon timer per round, fresh 26-key keyboard each round).
2. Type a plain-form synonym for the prompt word (`SAY: <WORD>`) and press `Enter`.
3. Every accepted word forces you to **shatter one of its letter keys** permanently for that round. Each letter shows `-N`, the exact number of remaining sayable words it will block.
4. Longer chains score more: each word awards `100 × (1 + broken keys)`.
5. Per-round ink stars: `★` at **3** words, `★★★` at **`best − 1`**, and `★★` midway between them.

## Controls

| Action | Keyboard | Mouse |
|---|---|---|
| Type letter | `A`–`Z` | Click on-screen key |
| Delete letter | `Backspace` | Click `⌫` |
| Submit / Advance | `Enter` | Click `ENTER` or button |
| Break a key | Press letter `A`–`Z` | Click letter tile or highlighted key |
| Show hint (`½` pts, max 2/round) | `?` | Click `HINT` |
| Give up round (confirm required) | `Esc` twice | Click `I'M OUT` → `CONFIRM` |
| Rules panel | `H` (between rounds) | Click `HOW TO PLAY` |

## Run Locally

Serve `game/` locally with Node 22:

```bash
node serve.ts
# open http://localhost:8080
```

You can also open `game/index.html` directly in a desktop browser (`file://`).

## Package Dossier

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and the screenshots listed in `shots.json`, then writes `out/dossier.json`.
