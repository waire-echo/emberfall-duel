# emberfall-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/waire-echo/emberfall-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/waire-echo/emberfall-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**EMBERFALL DUEL** — an original open-hand card duel against the Keeper of the last lantern.
His five cards lie face-up on the table and yours lie open to him: nothing is hidden, only unread.
Each trick you both commit one card at the same moment. Power is the card's value, +3 if it
matches the lantern suit, plus any momentum you have banked; the winner deals damage and fires
their suit's gift — Ember burns, Tide heals and draws, Gale banks momentum, Stone raises a
shield. The lantern (trump) changes suit every three tricks, Sovereigns fire their gift twice
as hard, tied tricks clash, and three drops of lantern oil let you swap a dead card. Three
difficulties, synthesized sound, keyboard play, fully offline.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in a desktop browser
```

Or simply open `game/index.html` through any static file server. No build step, no network
requests, no assets to load: the art is inline SVG and the sound is synthesized WebAudio.

The entry program (Node 22) copies `game/` and `screenshots/` to the output directory and
writes the judge's `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Balance and rules are covered by headless simulations (thousands of full matches across all
difficulties and player strategies):

```sh
node tests/simulate.mjs
```

## Layout

- `game/index.html` — the table: title screen, duel arena, victory/defeat screens, help
- `game/src/engine.js` — pure rules engine (deck, tricks, gifts, the Keeper's AI), DOM-free
- `game/src/main.js` — rendering, commit/reveal choreography, keyboard play, seeded shot states
- `game/src/art.js` — hand-drawn inline SVG: suit sigils, portraits, the trump lantern
- `game/src/audio.js` — synthesized sound kit (no audio files)
- `game/src/style.css` — the lantern-lit table
- `main.ts` — entry program; `vendor/makefun-game.ts` — the kit library, unchanged
- `screenshots/` — title, mid-duel, victory and defeat, rendered from the game itself
  (see `shots.json` for the seeded states)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
