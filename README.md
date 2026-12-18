# Skyforge Menagerie

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/waire-echo/emberfall-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/waire-echo/emberfall-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**SKYFORGE MENAGERIE** — a three-Warden campaign of living cards. Every hand
lies open: you read the Warden's five cards, he reads yours, and both commit
at the same moment. Nothing is hidden, only unread.

## The game

- **Campaign** — climb the sky-road through three Skywardens (Bramble,
  Storm, the Sky Sovereign). Life, deck and relics carry between duels;
  lose once and the run ends.
- **Card fusion** — forge two of your cards into one strike: combined power,
  trump if either half matches the lantern, and on a win *both* suit gifts
  and *both* rank keywords fire. It costs the extra card.
- **Suit gifts** — Ember burns, Tide heals and draws, Gale banks momentum,
  Stone raises shield. The lantern (trump, +3) changes suit every 3 tricks.
- **Rank keywords** — Echo (1–2) draw, Pierce (3–4) ignores shield,
  Drain (5–6) heal, Guard (7–8) shield, Sovereign (9) gift fires twice.
- **Draft** — after each victory choose 1 of 3 boons: relics that bend a
  gift (Ember Heart, Forge Hammer, Phoenix Plume…), a second Sovereign for
  your deck, or raw vitality.
- **Living cards** — 36 hand-drawn SVG creatures (Sparkpup to Phoenix
  Sovereign) whose size and regalia grow with rank, synthesized WebAudio
  sound + ambient music, keyboard play (1–7, F fuse, Enter, X, M, R),
  three difficulties, fully offline, no assets to load.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in a desktop browser
```

The entry program (Node 22) copies `game/` and `screenshots/` to the output
directory and writes the judge's `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Balance and rules are covered by headless simulations — thousands of duels
plus full three-Warden campaign runs with drafting and fusion:

```sh
node tests/simulate.mjs
```

## Layout

- `game/index.html` — title, campaign table, draft/victory/defeat, help
- `game/src/engine.js` — pure rules: deck, tricks, fusion, gifts, keywords,
  relics, the Warden AI (DOM-free, shared with the tests)
- `game/src/campaign.js` — the three Wardens, relic/boon pool, drafting
- `game/src/main.js` — rendering, commit/fusion choreography, draft flow,
  keyboard play, seeded screenshot states
- `game/src/art.js` — hand-drawn inline SVG: 36 living-card creatures,
  suit sigils, Warden portraits, the trump lantern
- `game/src/audio.js` — synthesized sound kit + ambient arpeggio
- `game/src/style.css` — the dawn sky-road table
- `main.ts` — entry program; `vendor/makefun-game.ts` — kit library, unchanged
- `screenshots/` — title, mid-campaign fusion strike, victory draft, defeat
  (seeded states in `shots.json`, rendered from the game itself)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
