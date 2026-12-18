// SKYFORGE MENAGERIE — the three-Warden campaign layer.
//
// A run is three duels up the sky-road. Your life, deck and relics carry
// between Wardens; after each victory you draft one of three boons — a
// relic that bends a suit gift, a Sovereign added to your deck, or raw
// vitality. Lose once and the run ends. This module is pure data + draft
// logic; engine.js resolves the duels themselves.

export const WARDENS = [
  {
    name: "Bramble Warden",
    tag: "Keeper of the lower gate · Ember-kin",
    suit: "ember",
    life: 20,
    shield: 0,
    sharpness: 0.45,
    intro: "The Bramble Warden bars the lower gate, thorns smoking. \"Show me a hand worth reading.\"",
    fallen: "The Bramble Warden kneels in the ash of his own thorns. The lower gate swings wide.",
  },
  {
    name: "Storm Warden",
    tag: "Rider of the crosswinds · Gale-kin",
    suit: "gale",
    life: 26,
    shield: 2,
    sharpness: 0.8,
    intro: "Above the clouds the Storm Warden circles, reading every card you hold. \"The wind sees all.\"",
    fallen: "The crosswinds die. The Storm Warden drifts down, laughing, and points you higher.",
  },
  {
    name: "The Sky Sovereign",
    tag: "Last light of the menagerie · Stone-kin",
    suit: "stone",
    life: 32,
    shield: 4,
    sharpness: 1,
    intro: "At the top of the sky-road the Sky Sovereign waits, crowned in living rock. \"Fuse well, little forger.\"",
    fallen: "The crown of rock splits with dawn-light. The whole menagerie bows to its new forger.",
  },
];

// Relics bend one rule each. They stack with suit gifts and fusion, so a
// drafted relic changes which cards you want to win tricks with.
export const RELICS = {
  "ember-heart": { icon: "♥", name: "Ember Heart", desc: "Your Ember gift burns for +1 more." },
  "tide-pearl": { icon: "◎", name: "Tide Pearl", desc: "Your Tide gift heals +1 more." },
  "gale-feather": { icon: "≋", name: "Gale Feather", desc: "Your Gale gift banks +1 more momentum." },
  "stone-idol": { icon: "▲", name: "Stone Idol", desc: "Your Stone gift raises +2 more shield." },
  "phoenix-plume": { icon: "✦", name: "Phoenix Plume", desc: "Once per run, death instead leaves you at 6 life." },
  "oil-flask": { icon: "◆", name: "Oil Flask", desc: "+2 lantern-oil swaps in every duel." },
  "forge-hammer": { icon: "⚒", name: "Forge Hammer", desc: "Your fusions strike for +2 power." },
  "glass-eye": { icon: "◉", name: "Glass Eye", desc: "Start every duel with +2 momentum." },
};

const BOON_POOL = [
  ...Object.entries(RELICS).map(([id, r]) => ({
    id: `relic:${id}`, kind: "relic", relic: id, icon: r.icon, name: r.name, desc: r.desc,
  })),
  { id: "card:ember-9", kind: "card", suit: "ember", value: 9, icon: "♛", name: "Phoenix Sovereign", desc: "Add a second Phoenix Sovereign (Ember 9) to your deck." },
  { id: "card:tide-9", kind: "card", suit: "tide", value: 9, icon: "♛", name: "Leviathan Sovereign", desc: "Add a second Leviathan Sovereign (Tide 9) to your deck." },
  { id: "card:gale-9", kind: "card", suit: "gale", value: 9, icon: "♛", name: "Roc Sovereign", desc: "Add a second Roc Sovereign (Gale 9) to your deck." },
  { id: "card:stone-9", kind: "card", suit: "stone", value: 9, icon: "♛", name: "Titan Sovereign", desc: "Add a second Titan Sovereign (Stone 9) to your deck." },
  { id: "vitality", kind: "vitality", icon: "✚", name: "Sky Vitality", desc: "+6 max life, and heal 6 now." },
  { id: "feast", kind: "feast", icon: "✚", name: "Warden's Feast", desc: "Heal to full life before the next duel." },
];

export function createCampaign() {
  return {
    stage: 0, // index into WARDENS
    playerLife: 24,
    playerMaxLife: 24,
    relics: [],
    bonusCards: [], // extra cards drafted into the shared deck
    boonsTaken: [],
    totalTricksWon: 0,
    totalTricks: 0,
    fusions: 0,
  };
}

// Offer three distinct boons the run does not already own.
export function draftBoons(campaign, rng = Math.random) {
  const owned = new Set(campaign.boonsTaken);
  const pool = BOON_POOL.filter((b) => b.kind === "feast" || !owned.has(b.id));
  const picks = [];
  const copy = [...pool];
  while (picks.length < 3 && copy.length) {
    picks.push(copy.splice(Math.floor(rng() * copy.length), 1)[0]);
  }
  return picks;
}

export function applyBoon(campaign, boon) {
  campaign.boonsTaken.push(boon.id);
  if (boon.kind === "relic") campaign.relics.push(boon.relic);
  else if (boon.kind === "card") {
    campaign.bonusCards.push({
      id: `${boon.suit}-${boon.value}-drafted-${campaign.bonusCards.length + 1}`,
      suit: boon.suit,
      value: boon.value,
    });
  } else if (boon.kind === "vitality") {
    campaign.playerMaxLife += 6;
    campaign.playerLife = Math.min(campaign.playerMaxLife, campaign.playerLife + 6);
  } else if (boon.kind === "feast") {
    campaign.playerLife = campaign.playerMaxLife;
  }
  return campaign;
}

// Between Wardens the road itself mends you a little.
export function mendBetweenWardens(campaign) {
  campaign.playerLife = Math.min(campaign.playerMaxLife, campaign.playerLife + 6);
  return campaign;
}
