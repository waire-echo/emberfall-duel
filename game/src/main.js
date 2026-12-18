// EMBERFALL DUEL — table UI. Renders engine state, runs the commit/reveal
// choreography, the ember particle backdrop and keyboard play. Seeded
// screenshot states (?shot=title|duel|victory|defeat&seed=n) render real
// mid-game positions through exactly the same code paths as live play.

import {
  SUITS, SUIT_KEYS, DIFFICULTIES, TRUMP_BONUS,
  createMatch, playTrick, exchangeCard, powerOf, buildDeck,
} from "./engine.js";
import { sigil, keeperPortrait, challengerPortrait, lantern } from "./art.js";
import { sfx, isMuted, toggleMuted } from "./audio.js";

const $ = (id) => document.getElementById(id);
const SHORT_GIFT = { ember: "+2 burn", tide: "heal 1 · draw 1", gale: "+2 momentum", stone: "+3 shield" };
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const seedParam = params.get("seed");

let state = null;
let difficulty = "duel";
let selectedId = null;
let busy = false;
let startedAt = 0;

$("keeper-portrait").innerHTML = keeperPortrait(74);
$("you-portrait").innerHTML = challengerPortrait(74);

/* ---------------- card rendering ---------------- */

function cardHTML(card, { trump, momentum = 0, keyHint = null, extraClass = "" } = {}) {
  const suit = SUITS[card.suit];
  const isTrump = card.suit === trump;
  const classes = ["card", isTrump ? "is-trump" : "", card.value === 9 ? "is-sovereign" : "", extraClass].join(" ");
  const flag = isTrump ? `<span class="trump-flag">lantern +${TRUMP_BONUS}</span>` : "";
  const key = keyHint ? `<span class="key-hint">${keyHint}</span>` : "";
  const momentumNote = momentum > 0 ? ` · +${momentum} momentum` : "";
  return `<div class="${classes}" data-card="${card.id}" role="button" tabindex="-1"
      aria-label="${card.name}, ${suit.name} ${card.value}${isTrump ? ", lantern suit" : ""}${momentumNote}"
      style="--suit:${suit.color};--suit-deep:${suit.deep}">
    <div class="card-band"></div>
    <div class="card-value">${card.value}</div>
    <div class="card-suit-name">${suit.name}</div>
    ${flag}
    <div class="card-medallion" style="color:${suit.deep}">${sigil(card.suit, 40)}</div>
    <div class="card-name">${card.name}</div>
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
  $("oil-count").textContent = "●".repeat(state.exchanges) + "○".repeat(3 - state.exchanges);
  $("trick-banner").textContent = state.over
    ? "The duel is done"
    : `Trick ${state.trick} · ${DIFFICULTIES[state.difficulty].label}`;
  $("keeper-tag").textContent =
    state.difficulty === "wrath" ? "He has stopped being gentle" :
    state.difficulty === "story" ? "Tender of the last lantern, kindly" :
    "Tender of the last lantern";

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
      extraClass: c.id === selectedId ? "selected" : "",
    }))
    .join("");
  for (const el of $("your-hand").querySelectorAll(".card"))
    el.addEventListener("click", () => selectCard(el.dataset.card));

  $("log").innerHTML = state.log.slice(-6).reverse().map((line) => `<li>${line}</li>`).join("");

  if (arena && !state.lastTrick) {
    $("slot-keeper").innerHTML = `<div class="slot-empty">The Keeper<br>waits</div>`;
    $("slot-you").innerHTML = `<div class="slot-empty">Your card<br>lands here</div>`;
    $("power-keeper").textContent = "";
    $("power-you").textContent = "";
  }
  updateControls();
}

function updateControls() {
  const canAct = state && !state.over && !busy && selectedId;
  $("btn-play").disabled = !canAct;
  $("btn-exchange").disabled = !(canAct && state.exchanges > 0);
  $("btn-exchange").textContent = state && state.exchanges > 0
    ? `Swap card (oil ×${state.exchanges})` : "Swap card (no oil)";
  document.body.classList.toggle("busy", busy);
}

function setMessage(html) { $("message").innerHTML = html; }

function selectCard(id) {
  if (busy || !state || state.over) return;
  if (selectedId === id) { commitSelected(); return; } // second click commits
  selectedId = id;
  sfx.select();
  const card = state.you.hand.find((c) => c.id === id);
  const power = powerOf(state, state.you, card);
  setMessage(`<b>${card.name}</b> — ${SUITS[card.suit].name} ${card.value}, power <b>${power}</b>. ` +
    `${SUITS[card.suit].gift}. Commit it, or pick another.`);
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
  selectedId = null;
  sfx.play();

  const events = playTrick(state, cardId);
  const reveal = events.find((e) => e.type === "reveal");
  const result = state.lastTrick;

  // Both cards land, then the powers count up.
  $("slot-you").innerHTML = cardHTML(reveal.yourCard, { trump: state.trump, extraClass: "dealt-you" });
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

  const gift = events.find((e) => e.type === "gift");
  const trumpChange = events.find((e) => e.type === "trump");
  if (state.over) {
    setMessage(state.over === "you"
      ? "The Keeper's lantern goes dark."
      : "Your lantern gutters out.");
    await wait(1500);
    showEnd();
  } else {
    let msg = result.winner === "clash"
      ? `Clash at ${reveal.yourPower}. Both take 2 and bank momentum.`
      : result.winner === "you"
        ? `Your <b>${reveal.yourCard.name}</b> takes the trick.${gift ? ` ${gift.text}.` : ""}`
        : `The Keeper's <b>${reveal.keeperCard.name}</b> takes the trick.${gift ? ` ${gift.text}.` : ""}`;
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
  sfx.exchange();
  setMessage(drawn
    ? `Oil burns, the card changes: <b>${drawn.name}</b> joins your hand.`
    : "The deck has nothing to give.");
  render({ arena: false });
}

/* ---------------- match flow ---------------- */

function startMatch() {
  state = createMatch({ difficulty, seed: seedParam === null ? null : Number(seedParam) });
  selectedId = null;
  busy = false;
  startedAt = Date.now();
  $("title-screen").hidden = true;
  $("end-screen").hidden = true;
  $("headline").hidden = true;
  state.lastTrick = null;
  render();
  setMessage(`The lantern burns <b>${SUITS[state.trump].name}</b>. Read his open hand, choose a card, and commit.`);
}

function showEnd() {
  const won = state.over === "you";
  const minutes = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  $("end-kicker").textContent = won ? "The road ahead is lit" : "The dark keeps its toll";
  const title = $("end-title");
  title.textContent = won ? "VICTORY" : "DEFEAT";
  title.className = won ? "" : "defeat";
  $("end-story").textContent = won
    ? "The Keeper bows over his dark lantern and steps aside. \"Well read,\" he says. \"The road is yours until the next night.\""
    : "The Keeper trims his wick and watches your light fail. \"Again,\" he says, not unkindly. \"The cards were all there to read.\"";
  $("end-stats").innerHTML = [
    [`${state.you.tricksWon} — ${state.keeper.tricksWon}`, "Tricks won"],
    [state.trick, "Tricks played"],
    [`${Math.max(0, state.you.life)} / ${Math.max(0, state.keeper.life)}`, "Life remaining"],
    [`${minutes}s`, "Duel length"],
  ].map(([v, label]) => `<div class="end-stat"><b>${v}</b><span>${label}</span></div>`).join("");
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
      <span class="diff-life">Keeper life ${cfg.keeperLife}${cfg.keeperShield ? ` · shield ${cfg.keeperShield}` : ""}</span>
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
  state = createMatch({ difficulty, seed: seedParam === null ? 7 : Number(seedParam) });
  startedAt = Date.now() - 214000;
  if (kind === "title") { renderTitle(); render(); return; }
  $("title-screen").hidden = true;

  // Play a few honest tricks: always commit your strongest readable line.
  const playStrong = () => {
    const best = [...state.you.hand].sort((a, b) => powerOf(state, state.you, b) - powerOf(state, state.you, a))[0];
    playTrick(state, best.id);
  };
  if (kind === "duel") {
    for (let i = 0; i < 4 && !state.over; i++) playStrong();
    const r = state.lastTrick;
    render({ arena: false });
    $("slot-you").innerHTML = cardHTML(r.yourCard, { trump: state.trump, extraClass: r.winner === "you" ? "winner" : "loser" });
    $("slot-keeper").innerHTML = cardHTML(r.keeperCard, { trump: state.trump, extraClass: r.winner === "keeper" ? "winner" : "loser" });
    $("power-you").innerHTML = `${r.yourPower} <span class="power-math">power</span>`;
    $("power-keeper").innerHTML = `${r.keeperPower} <span class="power-math">power</span>`;
    const headline = $("headline");
    headline.textContent = r.headline;
    headline.className = `headline ${r.winner === "keeper" ? "keeper" : r.winner === "clash" ? "clash" : ""}`;
    headline.hidden = false;
    const best = [...state.you.hand].sort((a, b) => powerOf(state, state.you, b) - powerOf(state, state.you, a))[0];
    selectedId = best.id;
    setMessage(r.winner === "you"
      ? `Your <b>${r.yourCard.name}</b> takes the trick. The lantern burns <b>${SUITS[state.trump].name}</b> — choose your next card.`
      : r.winner === "keeper"
        ? `The Keeper's <b>${r.keeperCard.name}</b> takes the trick. The lantern burns <b>${SUITS[state.trump].name}</b> — answer him.`
        : `Clash at ${r.yourPower}. The lantern burns <b>${SUITS[state.trump].name}</b> — choose your next card.`);
    render({ arena: false });
    return;
  }
  // victory / defeat: play the match out, then stage the ending honestly.
  let guard = 0;
  while (!state.over && guard++ < 80) {
    if (kind === "victory") playStrong();
    else {
      const weakest = [...state.you.hand].sort((a, b) => powerOf(state, state.you, a) - powerOf(state, state.you, b))[0];
      playTrick(state, weakest.id);
    }
  }
  // shots.json seeds are chosen so this honest line of play reaches the
  // ending the screenshot names — no life totals are staged by hand.
  render({ arena: false });
  const r = state.lastTrick;
  if (r) {
    $("slot-you").innerHTML = cardHTML(r.yourCard, { trump: state.trump });
    $("slot-keeper").innerHTML = cardHTML(r.keeperCard, { trump: state.trump });
    $("power-you").innerHTML = `${r.yourPower} <span class="power-math">power</span>`;
    $("power-keeper").innerHTML = `${r.keeperPower} <span class="power-math">power</span>`;
  }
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
  else if (e.key.toLowerCase() === "m") { toggleMuted(); syncSoundButton(); }
  else if (e.key.toLowerCase() === "r" && $("title-screen").hidden) startMatch();
  else if (e.key === "Escape") $("help-screen").hidden = true;
});

startEmbers();
if (shot) stageShot(shot);
else {
  // A live table behind the title, so the first frame is already the game.
  state = createMatch({ difficulty, seed: seedParam === null ? null : Number(seedParam) });
  renderTitle();
  render();
}
