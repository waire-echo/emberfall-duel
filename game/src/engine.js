// SKYFORGE MENAGERIE — pure game engine (no DOM), so the same rules drive
// the browser table and the Node simulation tests.
//
// An open-hand duel of living cards against three Skywardens (campaign.js).
// You see every card the Warden holds, and he sees yours. Each trick both
// sides commit at the same moment — or you FUSE two of your cards into one
// strike: combined power (minus 2), both suit gifts, both keywords.
// The lantern suit is trump (+3) and changes every three tricks. Winning a
// trick deals damage and fires your suit's gift:
//   Ember  burns for +2 damage        Tide   heals 1 and draws a card
//   Gale   banks +2 momentum          Stone  raises a 3-point shield
// Every card also carries a keyword by rank: Echo (1-2, win: draw),
// Pierce (3-4, damage ignores shield), Drain (5-6, win: heal 2),
// Guard (7-8, win: +2 shield), Sovereign (9, gift fires twice).
// Drafted relics bend gifts, momentum and fusion. A tied trick clashes:
// both take 2 and bank +1 momentum. First to 0 life loses the duel.

export const SUITS = {
  ember: {
    name: "Ember", color: "#ff6a3d", deep: "#8f2d12",
    gift: "Win: +2 burn damage",
    court: ["Sparkpup", "Cinderfox", "Hearthlynx", "Brandstag", "Pyreowl", "Flarehorn", "Wildfire Wolf", "Herald of Ash", "Phoenix Sovereign"],
  },
  tide: {
    name: "Tide", color: "#2ec4b6", deep: "#0d5c55",
    gift: "Win: heal 1, draw 1",
    court: ["Puddlepup", "Ripplet", "Current Eel", "Breaker Crab", "Deep Turtle", "Surge Serpent", "Maelstrom Maw", "Herald of Rain", "Leviathan Sovereign"],
  },
  gale: {
    name: "Gale", color: "#a78bfa", deep: "#4c2d95",
    gift: "Win: +2 momentum",
    court: ["Draft Finch", "Breeze Kite", "Gust Falcon", "Squall Crane", "Cyclone Bat", "Tempest Roc", "Skyfall Hawk", "Herald of Storms", "Roc Sovereign"],
  },
  stone: {
    name: "Stone", color: "#f2c14e", deep: "#7c5510",
    gift: "Win: gain 3 shield",
    court: ["Pebble Pup", "Shard Beetle", "Cairn Goat", "Bastion Boar", "Quarry Mole", "Monolith Bear", "Mountain Ram", "Herald of Earth", "Titan Sovereign"],
  },
};
export const SUIT_KEYS = Object.keys(SUITS);
export const TRUMP_BONUS = 3;
export const HAND_SIZE = 5;
export const MAX_HAND = 7;

// Difficulty scales the whole three-Warden run, not just one duel.
export const DIFFICULTIES = {
  story: { label: "Story Road", lifeScale: 0.85, aiSharpness: 0.3, blurb: "A gentler climb. Learn fusion and the lantern." },
  duel: { label: "Skyforge", lifeScale: 1, aiSharpness: 0.75, blurb: "The true run: three Wardens, drafted relics, no mercy at the top." },
  wrath: { label: "Sovereign's Wrath", lifeScale: 1.2, aiSharpness: 1, blurb: "Wardens at full strength from the first gate." },
};

// Rank keywords: the second layer of every card, after its suit gift.
export function keywordOf(card) {
  if (card.value <= 2) return { id: "echo", name: "Echo", text: "Win: draw 1" };
  if (card.value <= 4) return { id: "pierce", name: "Pierce", text: "Damage ignores shield" };
  if (card.value <= 6) return { id: "drain", name: "Drain", text: "Win: heal 2" };
  if (card.value <= 8) return { id: "guard", name: "Guard", text: "Win: +2 shield" };
  return { id: "sovereign", name: "Sovereign", text: "Gift fires twice" };
}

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

export function buildDeck(bonusCards = []) {
  const deck = [];
  for (const suit of SUIT_KEYS)
    for (let value = 1; value <= 9; value++)
      deck.push({ id: `${suit}-${value}`, suit, value, name: SUITS[suit].court[value - 1] });
  for (const bonus of bonusCards)
    deck.push({ ...bonus, name: SUITS[bonus.suit].court[bonus.value - 1] });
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

export function createMatch({
  difficulty = "duel", seed = null, warden = null,
  playerLife = 24, playerMaxLife = 24, bonusCards = [], relics = [],
} = {}) {
  const rng = seed === null ? Math.random : mulberry32(seed);
  const cfg = DIFFICULTIES[difficulty] ?? DIFFICULTIES.duel;
  const foe = warden ?? { name: "The Warden", life: 24, shield: 0, sharpness: cfg.aiSharpness };
  const state = {
    difficulty, rng, warden: foe, relics: [...relics],
    you: makeSide(playerMaxLife),
    keeper: makeSide(Math.round(foe.life * cfg.lifeScale), foe.shield ?? 0),
    deck: shuffle(buildDeck(bonusCards), rng),
    discard: [],
    trump: SUIT_KEYS[Math.floor(rng() * SUIT_KEYS.length)],
    trick: 1,
    exchanges: 3 + (relics.includes("oil-flask") ? 2 : 0),
    log: [],
    over: null, // "you" | "keeper"
    lastTrick: null,
  };
  state.you.life = Math.min(playerLife, playerMaxLife);
  if (relics.includes("glass-eye")) state.you.momentum = 2;
  drawTo(state, state.you, HAND_SIZE);
  drawTo(state, state.keeper, HAND_SIZE);
  pushLog(state, `${foe.name} takes the table. The lantern burns ${SUITS[state.trump].name} (+${TRUMP_BONUS}).`);
  return state;
}

export function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function powerOf(state, side, card) {
  return card.value + (card.suit === state.trump ? TRUMP_BONUS : 0) + side.momentum;
}

// Fusion: two living cards strike as one. Combined value minus the forge
// tax, trump if either half matches the lantern, both gifts and both
// keywords on a win — at the cost of the extra card.
export function fusedPowerOf(state, side, a, b) {
  const trump = a.suit === state.trump || b.suit === state.trump ? TRUMP_BONUS : 0;
  const hammer = side === state.you && state.relics.includes("forge-hammer") ? 2 : 0;
  return a.value + b.value - 2 + trump + side.momentum + hammer;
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

function applyDamage(state, side, amount, events, who, pierce = false) {
  const absorbed = pierce ? 0 : Math.min(side.shield, amount);
  side.shield -= absorbed;
  const dealt = amount - absorbed;
  side.life = Math.max(0, side.life - dealt);
  events.push({ type: "damage", who, amount: dealt, absorbed });
  return dealt;
}

function fireGift(state, winner, loser, card, events, who) {
  const twice = card.value === 9 ? 2 : 1;
  const suit = card.suit;
  const relic = (id) => who === "you" && state.relics.includes(id);
  if (suit === "ember") {
    const dealt = applyDamage(state, loser, 2 * twice + (relic("ember-heart") ? 1 : 0), events, who === "you" ? "keeper" : "you");
    events.push({ type: "gift", who, suit, text: `Ember burns for ${dealt}` });
  } else if (suit === "tide") {
    const healed = Math.min(twice + (relic("tide-pearl") ? 1 : 0), winner.maxLife - winner.life);
    winner.life += healed;
    let drew = 0;
    for (let i = 0; i < twice; i++) if (drawOne(state, winner)) drew++;
    events.push({ type: "gift", who, suit, text: `Tide heals ${healed}${drew ? ` and draws ${drew}` : ""}` });
  } else if (suit === "gale") {
    winner.momentum = Math.min(8, winner.momentum + 2 * twice + (relic("gale-feather") ? 1 : 0));
    events.push({ type: "gift", who, suit, text: `Gale banks momentum (${winner.momentum})` });
  } else if (suit === "stone") {
    winner.shield = Math.min(12, winner.shield + 3 * twice + (relic("stone-idol") ? 2 : 0));
    events.push({ type: "gift", who, suit, text: `Stone raises shield (${winner.shield})` });
  }
}

function fireKeyword(state, winner, card, events, who) {
  const kw = keywordOf(card);
  if (kw.id === "echo") {
    if (drawOne(state, winner)) events.push({ type: "keyword", who, text: `${card.name} echoes — draw 1` });
  } else if (kw.id === "drain") {
    const healed = Math.min(2, winner.maxLife - winner.life);
    winner.life += healed;
    if (healed) events.push({ type: "keyword", who, text: `${card.name} drains — heal ${healed}` });
  } else if (kw.id === "guard") {
    winner.shield = Math.min(12, winner.shield + 2);
    events.push({ type: "keyword", who, text: `${card.name} guards — shield ${winner.shield}` });
  }
}

// Resolve one trick. The Warden's card is chosen by the AI *before* it can
// see the player's pick, exactly as a simultaneous commit demands. Pass a
// second card id to fuse: both cards strike, gift and keyword together.
export function playTrick(state, playerCardId, fuseCardId = null) {
  if (state.over) return [];
  const you = state.you, keeper = state.keeper;
  const pi = you.hand.findIndex((c) => c.id === playerCardId);
  if (pi < 0) return [];
  const fi = fuseCardId ? you.hand.findIndex((c) => c.id === fuseCardId) : -1;
  if (fuseCardId && (fi < 0 || fi === pi)) return [];
  const keeperCard = chooseKeeperCard(state);
  const [yourCard] = you.hand.splice(pi, 1);
  const fuseCard = fi >= 0 ? you.hand.splice(you.hand.findIndex((c) => c.id === fuseCardId), 1)[0] : null;
  keeper.hand.splice(keeper.hand.indexOf(keeperCard), 1);

  const yourPower = fuseCard ? fusedPowerOf(state, you, yourCard, fuseCard) : powerOf(state, you, yourCard);
  const keeperPower = powerOf(state, keeper, keeperCard);
  you.momentum = 0;
  keeper.momentum = 0;

  const events = [{
    type: "reveal", yourCard, fuseCard, keeperCard, yourPower, keeperPower, trick: state.trick,
  }];
  const result = { yourCard, fuseCard, keeperCard, yourPower, keeperPower, winner: null, headline: "" };
  const yourName = fuseCard ? `${yourCard.name} + ${fuseCard.name}` : yourCard.name;

  if (yourPower === keeperPower) {
    result.winner = "clash";
    result.headline = "CLASH — both lights gutter";
    you.streak = 0; keeper.streak = 0;
    applyDamage(state, you, 2, events, "you");
    applyDamage(state, keeper, 2, events, "keeper");
    you.momentum = Math.min(8, you.momentum + 1);
    keeper.momentum = Math.min(8, keeper.momentum + 1);
    pushLog(state, `Trick ${state.trick}: ${yourName} meets ${keeperCard.name} at ${yourPower} — clash, both take 2.`);
  } else {
    const youWin = yourPower > keeperPower;
    const winner = youWin ? you : keeper;
    const loser = youWin ? keeper : you;
    const winCards = youWin ? [yourCard, fuseCard].filter(Boolean) : [keeperCard];
    const diff = Math.abs(yourPower - keeperPower);
    winner.streak++;
    loser.streak = 0;
    winner.tricksWon++;
    const streakBonus = Math.min(3, Math.max(0, winner.streak - 1));
    const damage = 1 + Math.min(6, diff) + streakBonus + (youWin && fuseCard ? 2 : 0);
    const pierce = winCards.some((c) => keywordOf(c).id === "pierce");
    result.winner = youWin ? "you" : "keeper";
    result.headline = youWin && fuseCard ? "FUSION STRIKE!" : youWin ? "YOUR TRICK" : "WARDEN'S TRICK";
    applyDamage(state, loser, damage, events, youWin ? "keeper" : "you", pierce);
    for (const card of winCards) {
      fireGift(state, winner, loser, card, events, youWin ? "you" : "keeper");
      fireKeyword(state, winner, card, events, youWin ? "you" : "keeper");
    }
    pushLog(state,
      `Trick ${state.trick}: ${yourName} (${yourPower}) vs ${keeperCard.name} (${keeperPower}) — ` +
      `${youWin ? "you win" : "the Warden wins"}, ${damage} damage${pierce ? " (pierce)" : ""}${streakBonus ? ` (streak +${streakBonus})` : ""}.`);
  }

  state.discard.push(yourCard, keeperCard);
  if (fuseCard) state.discard.push(fuseCard);
  state.lastTrick = result;

  // Phoenix Plume: the run refuses to end, once.
  if (you.life <= 0 && keeper.life > 0 && state.relics.includes("phoenix-plume")) {
    state.relics.splice(state.relics.indexOf("phoenix-plume"), 1);
    you.life = 6;
    events.push({ type: "revive", who: "you" });
    pushLog(state, "The Phoenix Plume burns — you rise at 6 life!");
  }

  if (keeper.life <= 0 || you.life <= 0) {
    state.over = keeper.life <= 0 && you.life > 0 ? "you"
      : you.life <= 0 && keeper.life > 0 ? "keeper"
      : you.tricksWon >= keeper.tricksWon ? "you" : "keeper";
    events.push({ type: "over", winner: state.over });
    pushLog(state, state.over === "you" ? `${state.warden.name} falls. The road opens.` : "Your light gutters out on the sky-road.");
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

// The Warden reads the open table: for each of his cards he weighs the
// outcome against every card you might commit, valuing damage, gifts,
// lethal lines and keeping sovereigns in reserve while he is healthy.
// Sharpness blends that judgement with noise (Story fumbles on purpose).
export function chooseKeeperCard(state) {
  const keeper = state.keeper, you = state.you;
  const sharpness = Math.min(1, (state.warden?.sharpness ?? 0.75) * 0.6 + DIFFICULTIES[state.difficulty].aiSharpness * 0.4);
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
        const kw = keywordOf(card).id;
        if (kw === "pierce" && you.shield > 0) score += 2.4;
        if (kw === "drain" && keeper.life < keeper.maxLife) score += 1.8;
        if (kw === "echo") score += 1.2;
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
