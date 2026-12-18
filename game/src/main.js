// SKYFORGE MENAGERIE — table UI. Renders engine + campaign state, runs the
// commit/fusion/reveal choreography, the draft between Wardens, the dawn
// particle backdrop and keyboard play. Seeded screenshot states
// (?shot=title|duel|victory|defeat&seed=n) render real positions reached by
// playing the engine, through exactly the same code paths as live play.

import {
  SUITS, SUIT_KEYS, DIFFICULTIES, TRUMP_BONUS,
  createMatch, playTrick, exchangeCard, powerOf, fusedPowerOf, buildDeck, keywordOf,
} from "./engine.js";
import { WARDENS, RELICS, createCampaign, draftBoons, applyBoon, mendBetweenWardens } from "./campaign.js";
import { sigil, wardenPortrait, challengerPortrait, lantern, creatureArt } from "./art.js";
import { sfx, isMuted, toggleMuted, startMusic } from "./audio.js";

const $ = (id) => document.getElementById(id);
const SHORT_GIFT = { ember: "+2 burn", tide: "heal 1 · draw 1", gale: "+2 momentum", stone: "+3 shield" };
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const seedParam = params.get("seed");

let state = null;
let campaign = createCampaign();
let difficulty = "duel";
let selectedId = null;
let fuseId = null;
let fuseArmed = false;
let busy = false;
let startedAt = 0;
let runSeed = null;

$("keeper-portrait").innerHTML = wardenPortrait(WARDENS[0].suit, 74);
$("you-portrait").innerHTML = challengerPortrait(74);

/* ---------------- card rendering ---------------- */

function cardHTML(card, { trump, momentum = 0, keyHint = null, extraClass = "" } = {}) {
  const suit = SUITS[card.suit];
  const kw = keywordOf(card);
  const isTrump = card.suit === trump;
  const classes = ["card", isTrump ? "is-trump" : "", card.value === 9 ? "is-sovereign" : "", extraClass].join(" ");
  const flag = isTrump ? `<span class="trump-flag">lantern +${TRUMP_BONUS}</span>` : "";
  const key = keyHint ? `<span class="key-hint">${keyHint}</span>` : "";
  const momentumNote = momentum > 0 ? ` · +${momentum} momentum` : "";
  return `<div class="${classes}" data-card="${card.id}" role="button" tabindex="-1"
      aria-label="${card.name}, ${suit.name} ${card.value}, ${kw.name}${isTrump ? ", lantern suit" : ""}${momentumNote}"
      style="--suit:${suit.color};--suit-deep:${suit.deep}">
    <div class="card-art">${creatureArt(card)}</div>
    <div class="card-value">${card.value}</div>
    <div class="card-suit-name">${suit.name}</div>
    ${flag}
    <div class="card-name">${card.name}</div>
    <div class="card-keyword">${kw.name}</div>
    <div class="card-gift">Win: ${SHORT_GIFT[card.suit]}</div>
    ${key}
  </div>`;
}

function chipsHTML(side) {
  const chips = [];
  if (side.shield > 0) chips.push(`<span class="chip shield">Shield ${side.shield}</span>`);
  if (side.momentum > 0) chips.push(`<span class="chip momentum">Momentum +${side.momentum}</span>`);
  if (side.streak >= 2) chips.push(`<span class="chip streak">Streak ×${side.streak}</span>`);
  if (!chips.length) chips.push(`<span class="chip empty">No shield · no momentum</span>`);
  return chips.join("");
}

function powerMath(card, side) {
  const parts = [`${card.value}`];
  if (card.suit === state.trump) parts.push(`+${TRUMP_BONUS} lantern`);
  return parts.join(" ");
}

/* ---------------- table rendering ---------------- */

function render({ arena = true } = {}) {
  if (!state) return;
  const { you, keeper } = state;
  $("keeper-life").textContent = keeper.life;
  $("you-life").textContent = you.life;
  $("keeper-life-fill").style.width = `${(keeper.life / keeper.maxLife) * 100}%`;
  $("you-life-fill").style.width = `${(you.life / you.maxLife) * 100}%`;
  $("keeper-chips").innerHTML = chipsHTML(keeper);
  $("you-chips").innerHTML = chipsHTML(you);
  $("deck-count").textContent = state.deck.length;
  $("discard-count").textContent = state.discard.length;
  $("tricks-won").textContent = `${you.tricksWon} — ${keeper.tricksWon}`;
  $("oil-count").textContent = "●".repeat(state.exchanges) || "—";
  $("trick-banner").textContent = state.over
    ? "The duel is done"
    : `Warden ${campaign.stage + 1}/3 · Trick ${state.trick} · ${DIFFICULTIES[state.difficulty].label}`;
  const warden = WARDENS[campaign.stage];
  $("keeper-name").textContent = warden.name;
  $("keeper-tag").textContent = warden.tag;
  $("keeper-hand-label").textContent = `${warden.name}'s open hand`;
  $("slot-keeper-label").textContent = warden.name.split(" ").slice(-1)[0];
  $("campaign-stage").textContent = `Warden ${campaign.stage + 1} of 3`;
  $("campaign-pips").innerHTML = WARDENS.map((w, i) =>
    `<div class="campaign-pip ${i < campaign.stage ? "done" : i === campaign.stage ? "now" : ""}">${i < campaign.stage ? "✓ " : ""}${w.name.replace("The ", "")}</div>`).join("");
  $("relic-row").innerHTML = campaign.relics.length
    ? campaign.relics.map((id) => `<span class="relic-chip" title="${RELICS[id].desc}">${RELICS[id].icon} ${RELICS[id].name}</span>`).join("")
    : `<span class="none">No relics yet — win a duel to draft one.</span>`;

  const trumpSuit = SUITS[state.trump];
  $("lantern-box").innerHTML = lantern(trumpSuit.color, 72);
  $("trump-label").innerHTML = `<span style="color:${trumpSuit.color}">${trumpSuit.name}</span> burns +${TRUMP_BONUS}`;

  $("suit-legend").innerHTML = SUIT_KEYS.map((key) => {
    const s = SUITS[key];
    return `<li class="${key === state.trump ? "is-trump" : ""}">
      <span class="legend-sigil" style="color:${s.color}">${sigil(key, 20)}</span>
      <b style="color:${s.color}">${s.name}</b><span>${s.gift.replace("Win: ", "")}</span></li>`;
  }).join("");

  $("keeper-hand").innerHTML = keeper.hand
    .map((c) => cardHTML(c, { trump: state.trump }))
    .join("");

  $("your-hand").innerHTML = you.hand
    .map((c, i) => cardHTML(c, {
      trump: state.trump, momentum: you.momentum, keyHint: i + 1,
      extraClass: c.id === selectedId ? "selected" : c.id === fuseId ? "fuse-pick" : "",
    }))
    .join("");
  for (const el of $("your-hand").querySelectorAll(".card"))
    el.addEventListener("click", () => selectCard(el.dataset.card));

  $("log").innerHTML = state.log.slice(-6).reverse().map((line) => `<li>${line}</li>`).join("");

  if (arena && !state.lastTrick) {
    $("slot-keeper").innerHTML = `<div class="slot-empty">The Warden<br>waits</div>`;
    $("slot-you").innerHTML = `<div class="slot-empty">Your card<br>lands here</div>`;
    $("power-keeper").textContent = "";
    $("power-you").textContent = "";
  }
  updateControls();
}

function updateControls() {
  const canAct = state && !state.over && !busy && selectedId;
  $("btn-play").disabled = !canAct;
  $("btn-play").textContent = fuseId ? "⚒ Fusion strike!" : "Commit card";
  $("btn-exchange").disabled = !(canAct && state.exchanges > 0 && !fuseId);
  $("btn-exchange").textContent = state && state.exchanges > 0
    ? `Swap (oil ×${state.exchanges})` : "Swap (no oil)";
  const fuseBtn = $("btn-fuse");
  fuseBtn.disabled = !(state && !state.over && !busy && selectedId && state.you.hand.length >= 2);
  fuseBtn.classList.toggle("armed", fuseArmed);
  fuseBtn.textContent = fuseId ? "⚒ Fused — ready" : fuseArmed ? "⚒ Pick second card…" : "⚒ Fuse two cards";
  document.body.classList.toggle("busy", busy);
}

function setMessage(html) { $("message").innerHTML = html; }

function selectCard(id) {
  if (busy || !state || state.over) return;
  if (fuseArmed && selectedId && id !== selectedId) {
    fuseId = id;
    fuseArmed = false;
    sfx.fuse();
    const a = state.you.hand.find((c) => c.id === selectedId);
    const b = state.you.hand.find((c) => c.id === fuseId);
    setMessage(`⚒ <b>${a.name} + ${b.name}</b> fused — power <b>${fusedPowerOf(state, state.you, a, b)}</b>, both gifts and keywords on a win. Fusion strike, or pick again to undo.`);
    render({ arena: false });
    return;
  }
  if (selectedId === id && !fuseId) { commitSelected(); return; } // second click commits
  selectedId = id;
  fuseId = null;
  fuseArmed = false;
  sfx.select();
  const card = state.you.hand.find((c) => c.id === id);
  const kw = keywordOf(card);
  setMessage(`<b>${card.name}</b> — ${SUITS[card.suit].name} ${card.value}, power <b>${powerOf(state, state.you, card)}</b>. ` +
    `${SUITS[card.suit].gift} · <b>${kw.name}</b>: ${kw.text}. Commit, fuse (F), or pick another.`);
  render({ arena: false });
}

function armFuse() {
  if (busy || !state || state.over || !selectedId) return;
  if (fuseId) { fuseId = null; fuseArmed = false; render({ arena: false }); return; }
  fuseArmed = !fuseArmed;
  sfx.select();
  if (fuseArmed) setMessage("⚒ Forge lit — pick a <b>second card</b> to fuse with your selection.");
  render({ arena: false });
}

/* ---------------- trick choreography ---------------- */

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function floatNumber(panelId, text, cls = "") {
  const panel = $(panelId);
  const rect = panel.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `float-num ${cls}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2}px`;
  el.style.top = `${rect.top + 26}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

async function commitSelected() {
  if (busy || !state || state.over || !selectedId) return;
  busy = true;
  updateControls();
  const cardId = selectedId;
  const fusedId = fuseId;
  selectedId = null;
  fuseId = null;
  fuseArmed = false;
  if (fusedId) { campaign.fusions++; sfx.fuse(); } else sfx.play();

  const events = playTrick(state, cardId, fusedId);
  const reveal = events.find((e) => e.type === "reveal");
  const result = state.lastTrick;

  // Both cards land, then the powers count up.
  $("slot-you").innerHTML = cardHTML(reveal.yourCard, { trump: state.trump, extraClass: "dealt-you" }) +
    (reveal.fuseCard ? `<div class="fuse-ghost">${cardHTML(reveal.fuseCard, { trump: state.trump })}</div>` : "");
  $("slot-keeper").innerHTML = cardHTML(reveal.keeperCard, { trump: state.trump, extraClass: "dealt-keeper" });
  $("power-you").innerHTML = "";
  $("power-keeper").innerHTML = "";
  $("headline").hidden = true;
  render({ arena: false });
  sfx.reveal();
  await wait(480);

  $("power-you").innerHTML = `${reveal.yourPower} <span class="power-math">power (${powerMath(reveal.yourCard, state.you)})</span>`;
  $("power-keeper").innerHTML = `${reveal.keeperPower} <span class="power-math">power (${powerMath(reveal.keeperCard, state.keeper)})</span>`;
  await wait(420);

  const headline = $("headline");
  headline.textContent = result.headline;
  headline.className = `headline pop ${result.winner === "keeper" ? "keeper" : result.winner === "clash" ? "clash" : ""}`;
  headline.hidden = false;

  const yourEl = $("slot-you").querySelector(".card");
  const keeperEl = $("slot-keeper").querySelector(".card");
  if (result.winner === "you") { yourEl.classList.add("winner"); keeperEl.classList.add("loser"); sfx.win(reveal.yourCard.suit, reveal.yourCard.value); }
  else if (result.winner === "keeper") { keeperEl.classList.add("winner"); yourEl.classList.add("loser"); sfx.lose(); }
  else { yourEl.classList.add("loser"); keeperEl.classList.add("loser"); sfx.clash(); }

  for (const e of events.filter((e) => e.type === "damage")) {
    const panel = e.who === "you" ? "you-panel" : "keeper-panel";
    if (e.amount > 0) { floatNumber(panel, `−${e.amount}`); $(panel).classList.add("hurt"); sfx.damage(); }
    if (e.absorbed > 0) floatNumber(panel, `shield −${e.absorbed}`, "shielded");
    setTimeout(() => $(panel).classList.remove("hurt"), 500);
  }
  render({ arena: false });

  const gift = events.filter((e) => e.type === "gift" || e.type === "keyword");
  const giftText = gift.map((e) => e.text).join(". ");
  if (events.some((e) => e.type === "revive")) { sfx.revive(); floatNumber("you-panel", "PHOENIX!", "heal"); }
  const trumpChange = events.find((e) => e.type === "trump");
  if (state.over) {
    setMessage(state.over === "you"
      ? `${WARDENS[campaign.stage].name} falls.`
      : "Your light gutters out on the sky-road.");
    await wait(1500);
    showEnd();
  } else {
    let msg = result.winner === "clash"
      ? `Clash at ${reveal.yourPower}. Both take 2 and bank momentum.`
      : result.winner === "you"
        ? `Your <b>${reveal.yourCard.name}${reveal.fuseCard ? ` + ${reveal.fuseCard.name}` : ""}</b> takes the trick.${giftText ? ` ${giftText}.` : ""}`
        : `${WARDENS[campaign.stage].name}'s <b>${reveal.keeperCard.name}</b> takes the trick.${giftText ? ` ${giftText}.` : ""}`;
    if (trumpChange) {
      msg += ` The lantern now burns <b>${SUITS[trumpChange.suit].name}</b>.`;
      $("lantern-box").classList.remove("swing");
      void $("lantern-box").offsetWidth;
      $("lantern-box").classList.add("swing");
      sfx.trump();
    }
    setMessage(msg + " Choose your next card.");
    await wait(650);
    headline.hidden = true;
  }
  busy = false;
  render({ arena: false });
  updateControls();
}

function swapSelected() {
  if (busy || !state || state.over || !selectedId || state.exchanges <= 0) return;
  const drawn = exchangeCard(state, selectedId);
  selectedId = drawn ? drawn.id : null;
  fuseId = null; fuseArmed = false;
  sfx.exchange();
  setMessage(drawn
    ? `Oil burns, the card changes: <b>${drawn.name}</b> joins your hand.`
    : "The deck has nothing to give.");
  render({ arena: false });
}

/* ---------------- campaign flow ---------------- */

function startStage() {
  const warden = WARDENS[campaign.stage];
  state = createMatch({
    difficulty,
    seed: runSeed === null ? null : runSeed + campaign.stage * 1013,
    warden,
    playerLife: campaign.playerLife,
    playerMaxLife: campaign.playerMaxLife,
    bonusCards: campaign.bonusCards,
    relics: campaign.relics,
  });
  selectedId = null;
  fuseId = null;
  fuseArmed = false;
  busy = false;
  $("keeper-portrait").innerHTML = wardenPortrait(warden.suit, 74);
  $("title-screen").hidden = true;
  $("end-screen").hidden = true;
  $("headline").hidden = true;
  state.lastTrick = null;
  render();
  setMessage(`${warden.intro} The lantern burns <b>${SUITS[state.trump].name}</b> — read his open hand.`);
}

function startMatch() {
  campaign = createCampaign();
  runSeed = seedParam === null ? null : Number(seedParam);
  startedAt = Date.now();
  startMusic();
  startStage();
}

function showEnd() {
  const won = state.over === "you";
  const warden = WARDENS[campaign.stage];
  campaign.playerLife = Math.max(0, state.you.life);
  campaign.totalTricksWon += state.you.tricksWon;
  campaign.totalTricks += state.trick;
  const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const finalWin = won && campaign.stage === WARDENS.length - 1;
  $("end-kicker").textContent = finalWin ? "The menagerie bows to its forger"
    : won ? `${warden.name} has fallen` : "The sky-road keeps its toll";
  const title = $("end-title");
  title.textContent = finalWin ? "CHAMPION" : won ? "VICTORY" : "DEFEAT";
  title.className = won ? "" : "defeat";
  $("end-story").textContent = won ? warden.fallen
    : `${warden.name} trims the dawn and watches your light fail. "Again," he says, not unkindly. "Every card was there to read."`;
  $("end-stats").innerHTML = [
    [`${campaign.stage + (won ? 1 : 0)} / 3`, "Wardens felled"],
    [`${campaign.totalTricksWon} — ${campaign.totalTricks - campaign.totalTricksWon}`, "Tricks won"],
    [campaign.fusions, "Fusions forged"],
    [campaign.relics.length, "Relics held"],
    [`${Math.max(0, state.you.life)} life`, "Life remaining"],
    [`${seconds}s`, "Run length"],
  ].map(([v, label]) => `<div class="end-stat"><b>${v}</b><span>${label}</span></div>`).join("");

  const draftBox = $("draft-box");
  if (won && !finalWin) {
    // Draft one of three boons, then climb.
    mendBetweenWardens(campaign);
    const rng = state.rng;
    const boons = draftBoons(campaign, rng);
    draftBox.hidden = false;
    $("draft-row").innerHTML = boons.map((b, i) => `
      <button type="button" class="draft-btn" data-boon="${i}">
        <span class="draft-icon">${b.icon}</span><b>${b.name}</b><span>${b.desc}</span>
      </button>`).join("");
    for (const btn of $("draft-row").querySelectorAll(".draft-btn"))
      btn.addEventListener("click", () => {
        applyBoon(campaign, boons[Number(btn.dataset.boon)]);
        campaign.stage++;
        sfx.draft();
        startStage();
      });
    $("btn-again").textContent = "Abandon run";
  } else {
    draftBox.hidden = true;
    $("btn-again").textContent = finalWin ? "Climb again" : "New run";
  }
  $("end-screen").hidden = false;
  if (won) sfx.victory(); else sfx.defeat();
}

/* ---------------- title screen ---------------- */

function renderTitle() {
  const sovereigns = buildDeck().filter((c) => c.value === 9);
  $("title-fan").innerHTML = sovereigns.map((c) => cardHTML(c, { trump: null })).join("");
  $("difficulty-row").innerHTML = Object.entries(DIFFICULTIES).map(([key, cfg]) => `
    <button type="button" class="difficulty-btn ${key === difficulty ? "selected" : ""}" data-difficulty="${key}">
      <b>${cfg.label}</b>
      <span class="diff-life">3 Wardens · life ×${cfg.lifeScale}</span>
      <span>${cfg.blurb}</span>
    </button>`).join("");
  for (const btn of $("difficulty-row").querySelectorAll(".difficulty-btn"))
    btn.addEventListener("click", () => { difficulty = btn.dataset.difficulty; sfx.select(); renderTitle(); });
}

/* ---------------- ember backdrop ---------------- */

function startEmbers() {
  const canvas = $("embers");
  const ctx = canvas.getContext("2d");
  let motes = [];
  function resize() {
    canvas.width = innerWidth; canvas.height = innerHeight;
    motes = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.2, vy: -(0.12 + Math.random() * 0.4),
      vx: (Math.random() - 0.5) * 0.22, hue: 24 + Math.random() * 22,
      a: 0.25 + Math.random() * 0.55, phase: Math.random() * Math.PI * 2,
    }));
  }
  resize();
  addEventListener("resize", resize);
  (function frame(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const m of motes) {
      m.y += m.vy; m.x += m.vx + Math.sin(t / 1600 + m.phase) * 0.14;
      if (m.y < -6) { m.y = canvas.height + 6; m.x = Math.random() * canvas.width; }
      const flicker = 0.75 + 0.25 * Math.sin(t / 300 + m.phase * 3);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${m.hue}, 96%, 64%, ${m.a * flicker})`;
      ctx.shadowColor = `hsla(${m.hue}, 96%, 60%, 0.8)`;
      ctx.shadowBlur = 9;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    requestAnimationFrame(frame);
  })(0);
}

/* ---------------- seeded screenshot states ----------------
   Real positions reached by playing the engine, frozen for the camera. */

function stageShot(kind) {
  document.body.classList.add("shot");
  difficulty = "duel";
  runSeed = seedParam === null ? 7 : Number(seedParam);
  campaign = createCampaign();
  startedAt = Date.now() - 214000;

  const strongest = () => [...state.you.hand].sort((a, b) => powerOf(state, state.you, b) - powerOf(state, state.you, a))[0];
  const weakest = () => [...state.you.hand].sort((a, b) => powerOf(state, state.you, a) - powerOf(state, state.you, b))[0];
  // A readable line: win cheaply when possible, fuse to break big lines.
  const playSmart = () => {
    const keeperBest = Math.max(...state.keeper.hand.map((c) => powerOf(state, state.keeper, c)));
    const sorted = [...state.you.hand].sort((a, b) => powerOf(state, state.you, a) - powerOf(state, state.you, b));
    const cheapWin = sorted.find((c) => powerOf(state, state.you, c) > keeperBest);
    if (cheapWin) { playTrick(state, cheapWin.id); return; }
    const [a, b] = sorted.slice(-2);
    if (a && b && fusedPowerOf(state, state.you, a, b) > keeperBest && state.keeper.life > 8) {
      campaign.fusions++;
      playTrick(state, b.id, a.id);
      return;
    }
    playTrick(state, sorted[0].id);
  };
  const showArena = () => {
    const r = state.lastTrick;
    if (!r) return;
    $("slot-you").innerHTML = cardHTML(r.yourCard, { trump: state.trump, extraClass: r.winner === "you" ? "winner" : "loser" }) +
      (r.fuseCard ? `<div class="fuse-ghost">${cardHTML(r.fuseCard, { trump: state.trump })}</div>` : "");
    $("slot-keeper").innerHTML = cardHTML(r.keeperCard, { trump: state.trump, extraClass: r.winner === "keeper" ? "winner" : "loser" });
    $("power-you").innerHTML = `${r.yourPower} <span class="power-math">power${r.fuseCard ? " · fused" : ""}</span>`;
    $("power-keeper").innerHTML = `${r.keeperPower} <span class="power-math">power</span>`;
    const headline = $("headline");
    headline.textContent = r.headline;
    headline.className = `headline ${r.winner === "keeper" ? "keeper" : r.winner === "clash" ? "clash" : ""}`;
    headline.hidden = false;
  };

  if (kind === "title") {
    startStage();
    $("title-screen").hidden = false;
    renderTitle();
    render();
    return;
  }
  if (kind === "duel") {
    // Mid-run: second Warden, two relics drafted, a fusion just landed.
    campaign.stage = 1;
    campaign.relics = ["ember-heart", "forge-hammer"];
    campaign.boonsTaken = ["relic:ember-heart", "relic:forge-hammer"];
    campaign.playerLife = 19;
    startStage();
    for (let i = 0; i < 3 && !state.over; i++) playSmart();
    // Forge the two strongest cards for the camera — a real fused trick.
    const sorted = [...state.you.hand].sort((a, b) => powerOf(state, state.you, b) - powerOf(state, state.you, a));
    campaign.fusions++;
    playTrick(state, sorted[0].id, sorted[1].id);
    selectedId = strongest().id;
    render({ arena: false });
    showArena();
    const r = state.lastTrick;
    setMessage(r.winner === "you"
      ? `⚒ <b>${r.yourCard.name} + ${r.fuseCard.name}</b> fused for ${r.yourPower} — both gifts fire. The lantern burns <b>${SUITS[state.trump].name}</b>.`
      : `The fusion lands for ${r.yourPower}. The lantern burns <b>${SUITS[state.trump].name}</b> — choose your next card.`);
    render({ arena: false });
    showArena();
    return;
  }
  if (kind === "victory") {
    // Fell the first Warden honestly, then freeze on the draft.
    startStage();
    let guard = 0;
    while (!state.over && guard++ < 80) playSmart();
    render({ arena: false });
    showArena();
    showEnd();
    return;
  }
  // defeat: climb to the Sky Sovereign and play the weakest line.
  campaign.stage = 2;
  campaign.relics = ["tide-pearl"];
  campaign.playerLife = 17;
  startStage();
  let guard = 0;
  while (!state.over && guard++ < 80) playTrick(state, weakest().id);
  render({ arena: false });
  showArena();
  showEnd();
}

/* ---------------- wiring ---------------- */

$("btn-start").addEventListener("click", startMatch);
$("btn-again").addEventListener("click", startMatch);
$("btn-change").addEventListener("click", () => {
  $("end-screen").hidden = true;
  $("title-screen").hidden = false;
  renderTitle();
});
$("btn-restart").addEventListener("click", () => {
  $("end-screen").hidden = true;
  $("title-screen").hidden = false;
  renderTitle();
});
$("btn-play").addEventListener("click", commitSelected);
$("btn-exchange").addEventListener("click", swapSelected);
$("btn-fuse").addEventListener("click", armFuse);
$("btn-help").addEventListener("click", () => { $("help-screen").hidden = false; });
$("btn-help-close").addEventListener("click", () => { $("help-screen").hidden = true; });

function syncSoundButton() {
  $("btn-sound").textContent = isMuted() ? "Sound off" : "Sound on";
  $("btn-sound").setAttribute("aria-pressed", String(isMuted()));
}
$("btn-sound").addEventListener("click", () => { toggleMuted(); syncSoundButton(); });
syncSoundButton();

addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "7") {
    const card = state?.you.hand[Number(e.key) - 1];
    if (card && $("title-screen").hidden && $("end-screen").hidden) selectCard(card.id);
  } else if (e.key === "Enter" || e.key === " ") {
    if (!$("title-screen").hidden) { e.preventDefault(); startMatch(); }
    else if (!$("end-screen").hidden) { e.preventDefault(); startMatch(); }
    else if (selectedId) { e.preventDefault(); commitSelected(); }
  } else if (e.key.toLowerCase() === "x") swapSelected();
  else if (e.key.toLowerCase() === "f") armFuse();
  else if (e.key.toLowerCase() === "m") { toggleMuted(); syncSoundButton(); }
  else if (e.key.toLowerCase() === "r" && $("title-screen").hidden) startMatch();
  else if (e.key === "Escape") $("help-screen").hidden = true;
});

startEmbers();
if (shot) stageShot(shot);
else {
  // A live table behind the title, so the first frame is already the game.
  runSeed = seedParam === null ? null : Number(seedParam);
  campaign = createCampaign();
  startStage();
  $("title-screen").hidden = false;
  renderTitle();
  render();
}
