// Headless balance + rules simulation for EMBERFALL DUEL.
// Plays thousands of full matches with a greedy reader, a random player and
// a weakest-card player against every difficulty, and asserts the engine
// always terminates with a winner, sane life totals and intact cards.
//   node tests/simulate.mjs

import { createMatch, playTrick, exchangeCard, powerOf, DIFFICULTIES } from "../game/src/engine.js";

function pickGreedy(state) {
  // Read the open hand: choose the card with the best expected swing.
  let best = null, bestScore = -Infinity;
  for (const card of state.you.hand) {
    const power = powerOf(state, state.you, card);
    let score = 0;
    for (const theirs of state.keeper.hand) {
      const theirPower = powerOf(state, state.keeper, theirs);
      if (power > theirPower) score += 3 + Math.min(6, power - theirPower);
      else if (power < theirPower) score -= 3 + Math.min(6, theirPower - power);
    }
    if (card.value >= 8 && state.trick <= 3) score -= 4; // keep sovereigns late
    if (score > bestScore) { bestScore = score; best = card; }
  }
  return best.id;
}

function playMatch(difficulty, seed, strategy) {
  const state = createMatch({ difficulty, seed });
  let guard = 0;
  while (!state.over) {
    if (++guard > 200) throw new Error(`match did not end (${difficulty}, seed ${seed})`);
    const hand = state.you.hand;
    if (!hand.length) throw new Error("player hand empty mid-match");
    let id;
    if (strategy === "greedy") id = pickGreedy(state);
    else if (strategy === "weakest") id = [...hand].sort((a, b) => powerOf(state, state.you, a) - powerOf(state, state.you, b))[0].id;
    else id = hand[Math.floor(state.rng() * hand.length)].id;
    const events = playTrick(state, id);
    if (!events.some((e) => e.type === "reveal")) throw new Error("trick produced no reveal");
    const total = state.deck.length + state.discard.length + state.you.hand.length + state.keeper.hand.length;
    if (total !== 36) throw new Error(`card count drifted to ${total}`);
    if (state.you.life < 0 || state.keeper.life < 0) throw new Error("negative life");
  }
  return state;
}

let failures = 0;
for (const difficulty of Object.keys(DIFFICULTIES)) {
  for (const strategy of ["greedy", "random", "weakest"]) {
    let wins = 0, tricks = 0;
    const N = 400;
    for (let seed = 1; seed <= N; seed++) {
      try {
        const end = playMatch(difficulty, seed * 7919, strategy);
        if (end.over === "you") wins++;
        tricks += end.trick;
      } catch (err) {
        failures++;
        console.error("FAIL", difficulty, strategy, seed, err.message);
      }
    }
    console.log(
      `${difficulty.padEnd(6)} vs ${strategy.padEnd(8)} player win ${(100 * wins / N).toFixed(1).padStart(5)}%  avg tricks ${(tricks / N).toFixed(1)}`,
    );
  }
}

// Exchange (lantern oil) rules.
{
  const state = createMatch({ difficulty: "duel", seed: 42 });
  const before = state.you.hand[0].id;
  const drawn = exchangeCard(state, before);
  if (!drawn || state.exchanges !== 2) { failures++; console.error("FAIL exchange basics"); }
  exchangeCard(state, state.you.hand[0].id);
  exchangeCard(state, state.you.hand[0].id);
  if (exchangeCard(state, state.you.hand[0].id) !== null) { failures++; console.error("FAIL exchange limit"); }
  console.log("exchange (lantern oil) rules checked");
}

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log("All simulations passed.");
