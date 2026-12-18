// EMBERFALL DUEL — pure game engine (no DOM), so the same rules drive the
// browser table and the Node simulation tests.
//
// A duel of open hands: you see every card the Keeper holds, and he sees
// yours. Each trick both sides commit one card at the same moment. The
// lantern suit is trump (+3 power) and the lantern changes hands every
// three tricks. Winning a trick deals damage and fires your suit's gift:
//   Ember  burns for +2 damage        Tide   heals 1 and draws a card
//   Gale   banks +2 momentum          Stone  raises a 3-point shield
// Momentum adds to the power of your next card and is spent when you play
// it. A tied trick is a clash: both sides take 2 and bank +1 momentum.
// First lantern to gutter out (0 life) loses. Sovereigns (value 9) fire
// their gift twice as hard.

export const SUITS = {
  ember: {
    name: "Ember", color: "#ff6a3d", deep: "#8f2d12",
    gift: "Win: +2 burn damage",
    court: ["Cinder", "Kindling", "Hearthfire", "Brand", "Pyre", "Flare", "Wildfire", "Herald of Ash", "Phoenix Sovereign"],
  },
  tide: {
    name: "Tide", color: "#2ec4b6", deep: "#0d5c55",
    gift: "Win: heal 1, draw 1",
    court: ["Droplet", "Ripple", "Current", "Breaker", "Deep", "Surge", "Maelstrom", "Herald of Rain", "Leviathan Sovereign"],
  },
  gale: {
    name: "Gale", color: "#a78bfa", deep: "#4c2d95",
    gift: "Win: +2 momentum",
    court: ["Draft", "Breeze", "Gust", "Squall", "Cyclone", "Tempest", "Skyfall", "Herald of Storms", "Roc Sovereign"],
  },
  stone: {
    name: "Stone", color: "#f2c14e", deep: "#7c5510",
    gift: "Win: gain 3 shield",
    court: ["Pebble", "Shard", "Cairn", "Bastion", "Quarry", "Monolith", "Mountain", "Herald of Earth", "Titan Sovereign"],
  },
};
export const SUIT_KEYS = Object.keys(SUITS);
export const TRUMP_BONUS = 3;
export const HAND_SIZE = 5;
export const MAX_HAND = 7;

export const DIFFICULTIES = {
  story: { label: "Story", keeperLife: 20, keeperShield: 0, aiSharpness: 0.25, blurb: "A gentle Keeper. Learn the lantern." },
  duel: { label: "Duel", keeperLife: 24, keeperShield: 0, aiSharpness: 0.75, blurb: "The true duel. He plays to win." },
  wrath: { label: "Keeper's Wrath", keeperLife: 30, keeperShield: 4, aiSharpness: 1, blurb: "No mercy. Bring your best reading." },
};

// Small deterministic RNG so seeded screenshots and tests replay exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildDeck() {
  const deck = [];
  for (const suit of SUIT_KEYS)
    for (let value = 1; value <= 9; value++)
      deck.push({ id: `${suit}-${value}`, suit, value, name: SUITS[suit].court[value - 1] });
  return deck;
}

function shuffle(cards, rng) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function makeSide(life, shield = 0) {
  return { life, maxLife: life, shield, momentum: 0, hand: [], streak: 0, tricksWon: 0 };
}

export function createMatch({ difficulty = "duel", seed = null } = {}) {
  const rng = seed === null ? Math.random : mulberry32(seed);
  const cfg = DIFFICULTIES[difficulty] ?? DIFFICULTIES.duel;
  const state = {
    difficulty, rng,
    you: makeSide(24),
    keeper: makeSide(cfg.keeperLife, cfg.keeperShield),
    deck: shuffle(buildDeck(), rng),
    discard: [],
    trump: SUIT_KEYS[Math.floor(rng() * SUIT_KEYS.length)],
    trick: 1,
    exchanges: 3, // lantern oil: swap a card from hand, three times a match
    log: [],
    over: null, // "you" | "keeper"
    lastTrick: null,
  };
  drawTo(state, state.you, HAND_SIZE);
  drawTo(state, state.keeper, HAND_SIZE);
  pushLog(state, `The lantern burns ${SUITS[state.trump].name}. ${SUITS[state.trump].name} cards carry +${TRUMP_BONUS} power.`);
  return state;
}

export function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function powerOf(state, side, card) {
  return card.value + (card.suit === state.trump ? TRUMP_BONUS : 0) + side.momentum;
}

function drawOne(state, side) {
  if (side.hand.length >= MAX_HAND) return null;
  if (state.deck.length === 0) {
    if (state.discard.length === 0) return null;
    state.deck = shuffle(state.discard.splice(0), state.rng);
    pushLog(state, "The discard is shuffled back into the deck.");
  }
  const card = state.deck.pop();
  side.hand.push(card);
  return card;
}

function drawTo(state, side, size) {
  while (side.hand.length < size && drawOne(state, side)) { /* fill hand */ }
}

// Spend one lantern oil to swap a hand card for a fresh draw.
export function exchangeCard(state, cardId) {
  if (state.over || state.exchanges <= 0) return null;
  const i = state.you.hand.findIndex((c) => c.id === cardId);
  if (i < 0) return null;
  const [gone] = state.you.hand.splice(i, 1);
  state.discard.push(gone);
  state.exchanges--;
  const drawn = drawOne(state, state.you);
  pushLog(state, `You burn lantern oil and trade ${gone.name} away.`);
  return drawn;
}

function applyDamage(state, side, amount, events, who) {
  const absorbed = Math.min(side.shield, amount);
  side.shield -= absorbed;
  const dealt = amount - absorbed;
  side.life = Math.max(0, side.life - dealt);
  events.push({ type: "damage", who, amount: dealt, absorbed });
  return dealt;
}

function fireGift(state, winner, loser, card, events, who) {
  const twice = card.value === 9 ? 2 : 1;
  const suit = card.suit;
  if (suit === "ember") {
    const dealt = applyDamage(state, loser, 2 * twice, events, who === "you" ? "keeper" : "you");
    events.push({ type: "gift", who, suit, text: `Ember burns for ${dealt}` });
  } else if (suit === "tide") {
    const healed = Math.min(twice, winner.maxLife - winner.life);
    winner.life += healed;
    let drew = 0;
    for (let i = 0; i < twice; i++) if (drawOne(state, winner)) drew++;
    events.push({ type: "gift", who, suit, text: `Tide heals ${healed}${drew ? ` and draws ${drew}` : ""}` });
  } else if (suit === "gale") {
    winner.momentum = Math.min(6, winner.momentum + 2 * twice);
    events.push({ type: "gift", who, suit, text: `Gale banks momentum (${winner.momentum})` });
  } else if (suit === "stone") {
    winner.shield = Math.min(9, winner.shield + 3 * twice);
    events.push({ type: "gift", who, suit, text: `Stone raises shield (${winner.shield})` });
  }
}

// Resolve one trick. The Keeper's card is chosen by the AI *before* it can
// see the player's pick, exactly as a simultaneous commit demands.
export function playTrick(state, playerCardId) {
  if (state.over) return [];
  const you = state.you, keeper = state.keeper;
  const pi = you.hand.findIndex((c) => c.id === playerCardId);
  if (pi < 0) return [];
  const keeperCard = chooseKeeperCard(state);
  const [yourCard] = you.hand.splice(pi, 1);
  keeper.hand.splice(keeper.hand.indexOf(keeperCard), 1);

  const yourPower = powerOf(state, you, yourCard);
  const keeperPower = powerOf(state, keeper, keeperCard);
  you.momentum = 0;
  keeper.momentum = 0;

  const events = [{
    type: "reveal", yourCard, keeperCard, yourPower, keeperPower, trick: state.trick,
  }];
  const result = { yourCard, keeperCard, yourPower, keeperPower, winner: null, headline: "" };

  if (yourPower === keeperPower) {
    result.winner = "clash";
    result.headline = "CLASH — both lanterns gutter";
    you.streak = 0; keeper.streak = 0;
    applyDamage(state, you, 2, events, "you");
    applyDamage(state, keeper, 2, events, "keeper");
    you.momentum = Math.min(6, you.momentum + 1);
    keeper.momentum = Math.min(6, keeper.momentum + 1);
    pushLog(state, `Trick ${state.trick}: ${yourCard.name} meets ${keeperCard.name} at ${yourPower} — clash, both take 2.`);
  } else {
    const youWin = yourPower > keeperPower;
    const winner = youWin ? you : keeper;
    const loser = youWin ? keeper : you;
    const winCard = youWin ? yourCard : keeperCard;
    const diff = Math.abs(yourPower - keeperPower);
    winner.streak++;
    loser.streak = 0;
    winner.tricksWon++;
    const streakBonus = Math.min(3, Math.max(0, winner.streak - 1));
    const damage = 1 + Math.min(5, diff) + streakBonus;
    result.winner = youWin ? "you" : "keeper";
    result.headline = youWin ? "YOUR TRICK" : "THE KEEPER'S TRICK";
    applyDamage(state, loser, damage, events, youWin ? "keeper" : "you");
    fireGift(state, winner, loser, winCard, events, youWin ? "you" : "keeper");
    pushLog(state,
      `Trick ${state.trick}: ${yourCard.name} (${yourPower}) vs ${keeperCard.name} (${keeperPower}) — ` +
      `${youWin ? "you win" : "the Keeper wins"}, ${damage} damage${streakBonus ? ` (streak +${streakBonus})` : ""}.`);
  }

  state.discard.push(yourCard, keeperCard);
  state.lastTrick = result;

  if (keeper.life <= 0 || you.life <= 0) {
    // A clash can gutter both lanterns; the side that dealt the final
    // blow — or, in a double gutter, the one who won more tricks — prevails.
    state.over = keeper.life <= 0 && you.life > 0 ? "you"
      : you.life <= 0 && keeper.life > 0 ? "keeper"
      : you.tricksWon >= keeper.tricksWon ? "you" : "keeper";
    events.push({ type: "over", winner: state.over });
    pushLog(state, state.over === "you" ? "The Keeper's lantern goes dark. You win." : "Your lantern gutters out. The Keeper wins.");
    return events;
  }

  drawTo(state, you, HAND_SIZE);
  drawTo(state, keeper, HAND_SIZE);
  state.trick++;
  if ((state.trick - 1) % 3 === 0) {
    const others = SUIT_KEYS.filter((s) => s !== state.trump);
    state.trump = others[Math.floor(state.rng() * others.length)];
    events.push({ type: "trump", suit: state.trump });
    pushLog(state, `The lantern changes hands — now it burns ${SUITS[state.trump].name}.`);
  }
  return events;
}

// The Keeper reads the open table: for each of his cards he weighs the
// outcome against every card you might commit, valuing damage, gifts,
// lethal lines and keeping sovereigns in reserve while he is healthy.
// Sharpness blends that judgement with noise (Story fumbles on purpose).
export function chooseKeeperCard(state) {
  const keeper = state.keeper, you = state.you;
  const sharpness = DIFFICULTIES[state.difficulty].aiSharpness;
  let best = null, bestScore = -Infinity;
  for (const card of keeper.hand) {
    const power = powerOf(state, keeper, card);
    let score = 0;
    for (const yours of you.hand) {
      const yourPower = powerOf(state, you, yours);
      if (power > yourPower) {
        const damage = 1 + Math.min(5, power - yourPower);
        score += 3 + damage * 1.6;
        if (damage >= you.life + you.shield) score += 60; // lethal
        if (card.suit === "ember") score += 3.2;
        if (card.suit === "tide") score += keeper.life < keeper.maxLife ? 2.6 : 1.4;
        if (card.suit === "gale") score += 2.2;
        if (card.suit === "stone") score += keeper.life <= 10 ? 3.4 : 1.8;
      } else if (power === yourPower) {
        score += keeper.life > you.life ? 0.6 : -1.2;
      } else {
        const taken = 1 + Math.min(5, yourPower - power);
        score -= 3 + taken * 1.5;
        if (taken >= keeper.life + keeper.shield) score -= 60;
      }
    }
    score /= Math.max(1, you.hand.length);
    // Don't spend a sovereign to swat a cinder while the night is young.
    if (card.value >= 8 && keeper.life > 12 && state.trick <= 4) score -= (card.value - 7) * 1.1;
    if (card.suit === state.trump && card.value <= 3) score += 0.8; // cheap trump is efficient
    score += (state.rng() - 0.5) * 14 * (1 - sharpness);
    if (score > bestScore) { bestScore = score; best = card; }
  }
  return best;
}
