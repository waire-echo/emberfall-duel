// Headless balance + rules simulation for SKYFORGE MENAGERIE.
// Plays thousands of full matches with a greedy reader, a random player and
// a weakest-card player against every difficulty, and asserts the engine
// always terminates with a winner, sane life totals and intact cards.
//   node tests/simulate.mjs

import { createMatch, playTrick, exchangeCard, powerOf, fusedPowerOf, DIFFICULTIES } from "../game/src/engine.js";
import { WARDENS, createCampaign, draftBoons, applyBoon, mendBetweenWardens } from "../game/src/campaign.js";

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

function playMatch(difficulty, seed, strategy, opts = {}) {
  const state = createMatch({ difficulty, seed, ...opts });
  let guard = 0;
  while (!state.over) {
    if (++guard > 200) throw new Error(`match did not end (${difficulty}, seed ${seed})`);
    const hand = state.you.hand;
    if (!hand.length) throw new Error("player hand empty mid-match");
    let id;
    if (strategy === "greedy") id = pickGreedy(state);
    else if (strategy === "weakest") id = [...hand].sort((a, b) => powerOf(state, state.you, a) - powerOf(state, state.you, b))[0].id;
    else id = hand[Math.floor(state.rng() * hand.length)].id;
    // The greedy reader fuses when no single card beats the Warden's best.
    let fuseId = null;
    if (strategy === "greedy" && hand.length >= 2) {
      const keeperBest = Math.max(...state.keeper.hand.map((c) => powerOf(state, state.keeper, c)));
      const sorted = [...hand].sort((a, b) => powerOf(state, state.you, b) - powerOf(state, state.you, a));
      if (powerOf(state, state.you, sorted[0]) <= keeperBest &&
          fusedPowerOf(state, state.you, sorted[0], sorted[1]) > keeperBest && state.keeper.life > 9) {
        id = sorted[0].id; fuseId = sorted[1].id;
      }
    }
    const events = playTrick(state, id, fuseId);
    if (!events.some((e) => e.type === "reveal")) throw new Error("trick produced no reveal");
    const total = state.deck.length + state.discard.length + state.you.hand.length + state.keeper.hand.length;
    const expected = 36 + (opts.bonusCards?.length ?? 0);
    if (total !== expected) throw new Error(`card count drifted to ${total}, expected ${expected}`);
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

// Full campaign runs: three Wardens, drafting between victories.
{
  let champions = 0, runs = 0;
  for (let seed = 1; seed <= 300; seed++) {
    runs++;
    const campaign = createCampaign();
    let alive = true;
    for (let stage = 0; stage < WARDENS.length && alive; stage++) {
      campaign.stage = stage;
      const end = playMatch("duel", seed * 104729 + stage * 7919, "greedy", {
        warden: WARDENS[stage],
        playerLife: campaign.playerLife,
        playerMaxLife: campaign.playerMaxLife,
        bonusCards: campaign.bonusCards,
        relics: campaign.relics,
      });
      campaign.playerLife = Math.max(0, end.you.life);
      campaign.relics = end.relics; // a spent Phoenix Plume stays spent
      if (end.over !== "you") { alive = false; break; }
      if (stage < WARDENS.length - 1) {
        mendBetweenWardens(campaign);
        const boons = draftBoons(campaign, end.rng);
        if (boons.length !== 3) { failures++; console.error("FAIL draft size"); }
        applyBoon(campaign, boons[0]);
      }
    }
    if (alive) champions++;
  }
  console.log(`campaign (duel, greedy+fuse) champion ${(100 * champions / runs).toFixed(1)}% of ${runs} runs`);
  if (champions === 0) { failures++; console.error("FAIL campaign unwinnable"); }
}

// Fusion + relic + revive rules.
{
  const state = createMatch({ difficulty: "duel", seed: 99, relics: ["forge-hammer", "phoenix-plume", "oil-flask"] });
  if (state.exchanges !== 5) { failures++; console.error("FAIL oil flask"); }
  const [a, b] = state.you.hand;
  const events = playTrick(state, a.id, b.id);
  if (!events.some((e) => e.type === "reveal" && e.fuseCard)) { failures++; console.error("FAIL fusion reveal"); }
  const dying = createMatch({ difficulty: "wrath", seed: 5, warden: WARDENS[2], playerLife: 1, relics: ["phoenix-plume"] });
  const weak = [...dying.you.hand].sort((x, y) => powerOf(dying, dying.you, x) - powerOf(dying, dying.you, y))[0];
  playTrick(dying, weak.id);
  if (dying.over === "keeper" && dying.relics.includes("phoenix-plume")) { failures++; console.error("FAIL plume revive"); }
  console.log("fusion / relic / revive rules checked");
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
