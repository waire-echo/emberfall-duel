// Hand-drawn inline SVG art: the four suit sigils, the Keeper's portrait
// and the lantern that marks trump. Everything is vector paths drawn for
// this game — no image files, no icon fonts, works fully offline.

const SIGILS = {
  // A licking flame with a bright heart.
  ember: `<path d="M50 4 C58 22 76 30 76 54 a26 26 0 1 1 -52 0 C24 38 34 30 40 18 C42 28 47 32 50 34 C47 22 47 12 50 4 Z" fill="currentColor"/>
          <path d="M50 44 C55 52 62 56 62 66 a12 12 0 1 1 -24 0 C38 57 45 52 50 44 Z" fill="#fff3d6" opacity=".9"/>`,
  // Three stacked waves breaking left to right.
  tide: `<path d="M6 34 q11 -14 22 0 t22 0 t22 0 t22 0" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>
         <path d="M6 58 q11 -14 22 0 t22 0 t22 0 t22 0" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" opacity=".65"/>
         <path d="M6 82 q11 -14 22 0 t22 0 t22 0 t22 0" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" opacity=".35"/>`,
  // A spiral gust curling into itself.
  gale: `<path d="M14 30 h44 a14 14 0 1 0 -14 -14" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>
         <path d="M8 56 h62 a16 16 0 1 1 -16 16" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" opacity=".7"/>
         <path d="M22 82 h30" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" opacity=".45"/>`,
  // Twin peaks with a snowcap notch.
  stone: `<path d="M4 88 L38 26 L54 54 L66 34 L96 88 Z" fill="currentColor"/>
          <path d="M38 26 L47 41 L41 45 L35 40 L30 44 Z" fill="#fff7e0" opacity=".95"/>`,
};

export function sigil(suit, size = 44) {
  return `<svg class="sigil" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">${SIGILS[suit]}</svg>`;
}

// The Keeper: a hooded lantern-tender with ember eyes, drawn in flat shapes.
export function keeperPortrait(size = 92) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
    <defs><radialGradient id="kglow" cx="50%" cy="62%" r="55%">
      <stop offset="0%" stop-color="#ffb25e" stop-opacity=".55"/>
      <stop offset="100%" stop-color="#ffb25e" stop-opacity="0"/>
    </radialGradient></defs>
    <circle cx="60" cy="60" r="58" fill="url(#kglow)"/>
    <path d="M60 8 C86 8 100 30 100 56 L104 112 L16 112 L20 56 C20 30 34 8 60 8 Z" fill="#2b2350"/>
    <path d="M60 8 C86 8 100 30 100 56 L101 74 C92 44 80 26 60 24 C40 26 28 44 19 74 L20 56 C20 30 34 8 60 8 Z" fill="#3d3270"/>
    <ellipse cx="60" cy="58" rx="25" ry="29" fill="#17122e"/>
    <circle cx="50" cy="56" r="4.4" fill="#ffb25e"/>
    <circle cx="70" cy="56" r="4.4" fill="#ffb25e"/>
    <path d="M50 76 q10 6 20 0" fill="none" stroke="#8f7fd6" stroke-width="3" stroke-linecap="round"/>
    <path d="M34 112 C40 94 48 88 60 88 C72 88 80 94 86 112 Z" fill="#241c47"/>
    <g transform="translate(88 78)">
      <rect x="-3" y="-14" width="6" height="5" rx="2" fill="#f2c14e"/>
      <path d="M-10 -9 h20 l-3 24 h-14 Z" fill="#3a2c14" stroke="#f2c14e" stroke-width="2.4"/>
      <path d="M0 -4 C3 1 6 3 6 8 a6 6 0 1 1 -12 0 C-6 3 -3 1 0 -4 Z" fill="#ffb25e"/>
    </g>
  </svg>`;
}

// You: the challenger, a cloaked figure with a teal scarf and your own lamp.
export function challengerPortrait(size = 92) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
    <defs><radialGradient id="uglow" cx="50%" cy="62%" r="55%">
      <stop offset="0%" stop-color="#2ec4b6" stop-opacity=".4"/>
      <stop offset="100%" stop-color="#2ec4b6" stop-opacity="0"/>
    </radialGradient></defs>
    <circle cx="60" cy="60" r="58" fill="url(#uglow)"/>
    <path d="M60 10 C84 10 98 30 98 54 L102 112 L18 112 L22 54 C22 30 36 10 60 10 Z" fill="#0f3d44"/>
    <path d="M60 10 C84 10 98 30 98 54 L99 70 C90 42 78 26 60 24 C42 26 30 42 21 70 L22 54 C22 30 36 10 60 10 Z" fill="#17616b"/>
    <ellipse cx="60" cy="57" rx="24" ry="28" fill="#f2c9a0"/>
    <circle cx="51" cy="55" r="3.4" fill="#26303a"/>
    <circle cx="69" cy="55" r="3.4" fill="#26303a"/>
    <path d="M44 46 q7 -4 13 -1 M63 45 q7 -3 13 1" fill="none" stroke="#26303a" stroke-width="3" stroke-linecap="round"/>
    <path d="M51 72 q9 7 18 0" fill="none" stroke="#a85f3c" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M36 88 q24 12 48 0 l4 24 h-56 Z" fill="#2ec4b6"/>
    <path d="M36 88 q24 12 48 0 l1.4 8 q-25 11 -50.8 0 Z" fill="#25a89b"/>
    <g transform="translate(24 80)">
      <rect x="-3" y="-14" width="6" height="5" rx="2" fill="#f2c14e"/>
      <path d="M-10 -9 h20 l-3 24 h-14 Z" fill="#3a2c14" stroke="#f2c14e" stroke-width="2.4"/>
      <path d="M0 -4 C3 1 6 3 6 8 a6 6 0 1 1 -12 0 C-6 3 -3 1 0 -4 Z" fill="#ffd166"/>
    </g>
  </svg>`;
}

// The trump lantern, tinted by whichever suit it currently burns.
export function lantern(color, size = 64) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 80 100" aria-hidden="true">
    <path d="M40 2 v10" stroke="#f2c14e" stroke-width="4" stroke-linecap="round"/>
    <circle cx="40" cy="6" r="5" fill="none" stroke="#f2c14e" stroke-width="3.4"/>
    <path d="M22 18 h36 l4 10 h-44 Z" fill="#54401c"/>
    <path d="M18 28 h44 l-5 52 h-34 Z" fill="#241a0c" stroke="#f2c14e" stroke-width="3"/>
    <path d="M40 36 C47 46 54 51 54 62 a14 14 0 1 1 -28 0 C26 51 33 46 40 36 Z" fill="${color}"/>
    <path d="M40 54 C44 59 47 62 47 67 a7 7 0 1 1 -14 0 C33 62 36 59 40 54 Z" fill="#fff3d6"/>
    <path d="M23 80 h34 l3 8 h-40 Z" fill="#54401c"/>
    <path d="M28 32 v44 M52 32 v44" stroke="#f2c14e" stroke-width="2" opacity=".55"/>
  </svg>`;
}

// ---------------------------------------------------------------------------
// Living-card art. Every card is a creature in its own sky: a scenic SVG
// (dawn gradient, sun, terrain) with a suit creature whose size and regalia
// grow with its rank. Sovereigns get a halo, crown and foil sparkles.
// All paths are drawn for this game; gradients are keyed per card id.

const SKIES = {
  ember: ["#3b1054", "#b83a2e", "#ff9a3d", "#ffd166"],
  tide: ["#062a4a", "#0e6e8c", "#2ec4b6", "#b8f1e4"],
  gale: ["#2b1b5e", "#6d4ac8", "#a78bfa", "#ffd6f2"],
  stone: ["#2e2110", "#8a5a1d", "#f2c14e", "#fff0c2"],
};

function creature(suit, value) {
  const s = 0.74 + value * 0.042; // rank made visible: bigger beast, bigger card
  const crown = value === 9
    ? `<g fill="#ffd166" stroke="#b97e10" stroke-width="2"><path d="M82 26 l6 -14 l7 10 l7 -14 l6 18 z"/></g>
       <circle cx="95" cy="38" r="34" fill="none" stroke="#ffe9a8" stroke-width="3" opacity=".85"/>`
    : "";
  const sparkles = value >= 7
    ? `<g fill="#fff7d6"><path d="M28 34 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z"/><path d="M162 58 l2.4 6.4 l6.4 2.4 l-6.4 2.4 l-2.4 6.4 l-2.4 -6.4 l-6.4 -2.4 l6.4 -2.4z"/><circle cx="150" cy="26" r="3"/><circle cx="40" cy="86" r="2.6"/></g>`
    : "";
  let body = "";
  if (suit === "ember") {
    // Phoenix: swept wings, flame tail, crested head.
    body = `
      <path d="M95 78 C60 40 30 34 8 48 C34 52 44 66 40 84 C58 74 76 78 88 92 Z" fill="#e8482e"/>
      <path d="M95 78 C130 40 160 34 182 48 C156 52 146 66 150 84 C132 74 114 78 102 92 Z" fill="#f2622e"/>
      <path d="M95 96 C84 116 78 132 84 148 C90 134 94 128 95 118 C97 130 102 138 108 148 C112 130 106 112 95 96Z" fill="#ffb25e"/>
      <ellipse cx="95" cy="88" rx="21" ry="27" fill="#ff7a3d"/>
      <ellipse cx="95" cy="94" rx="12" ry="18" fill="#ffd166"/>
      <circle cx="95" cy="56" r="15" fill="#ff8a3d"/>
      <path d="M95 42 C90 28 96 18 106 12 C104 24 108 30 114 34 C104 38 98 42 95 48Z" fill="#ffd166"/>
      <path d="M108 56 l16 5 l-15 7z" fill="#7c2d12"/>
      <circle cx="100" cy="53" r="3.2" fill="#2a1005"/>`;
  } else if (suit === "tide") {
    // Leviathan: an S-curved sea serpent over breaking waves.
    body = `
      <path d="M18 118 C52 84 76 128 104 96 C126 72 142 66 162 78" fill="none" stroke="#0e8c7f" stroke-width="27" stroke-linecap="round"/>
      <path d="M18 118 C52 84 76 128 104 96 C126 72 142 66 162 78" fill="none" stroke="#2ec4b6" stroke-width="17" stroke-linecap="round"/>
      <path d="M52 96 l-8 -26 l24 14z M96 104 l2 -28 l20 20z" fill="#b8f1e4"/>
      <circle cx="166" cy="76" r="17" fill="#17a398"/>
      <path d="M158 62 l-6 -20 l18 12z" fill="#b8f1e4"/>
      <path d="M180 78 l16 4 l-14 8z" fill="#0d5c55"/>
      <circle cx="171" cy="72" r="3.4" fill="#04202a"/>
      <path d="M14 132 q14 -12 28 0 t28 0 t28 0 t28 0 t28 0 t28 0" fill="none" stroke="#dffcf4" stroke-width="6" stroke-linecap="round" opacity=".9"/>`;
  } else if (suit === "gale") {
    // Roc: wings spread over cloud banks, ribbon tail feathers.
    body = `
      <path d="M95 80 C58 34 26 26 4 40 C30 46 40 58 34 74 C54 64 76 68 88 84Z" fill="#7c5cd6"/>
      <path d="M95 80 C132 34 164 26 186 40 C160 46 150 58 156 74 C136 64 114 68 102 84Z" fill="#8f6fe8"/>
      <path d="M86 104 C76 124 66 134 52 140 C68 146 82 140 90 128 C94 140 104 148 118 148 C106 136 100 120 100 104Z" fill="#c4b0ff"/>
      <ellipse cx="95" cy="90" rx="19" ry="26" fill="#a78bfa"/>
      <ellipse cx="95" cy="96" rx="11" ry="17" fill="#efe8ff"/>
      <circle cx="95" cy="58" r="14" fill="#b79cff"/>
      <path d="M95 46 C88 34 90 24 98 16 C100 28 106 32 112 34 C104 40 98 44 95 50Z" fill="#ffd6f2"/>
      <path d="M107 58 l17 6 l-16 7z" fill="#4c2d95"/>
      <circle cx="100" cy="55" r="3.2" fill="#1d0f42"/>`;
  } else {
    // Titan: a rocky golem with a crystal heart, rooted in the peaks.
    body = `
      <path d="M58 148 L66 92 L52 74 L74 58 L88 70 L102 56 L124 66 L138 82 L128 148Z" fill="#8a6a3b"/>
      <path d="M66 92 L88 70 L102 56 L124 66 L118 148 L74 148Z" fill="#a37c46"/>
      <path d="M52 74 L30 104 L44 116 L62 96Z M138 82 L162 108 L146 122 L128 100Z" fill="#75582f"/>
      <polygon points="95,86 108,104 95,128 82,104" fill="#ffd166" stroke="#fff3d6" stroke-width="2.5"/>
      <path d="M74 58 L82 34 L95 48 L108 30 L118 58 L102 66 L88 70Z" fill="#96703c"/>
      <circle cx="88" cy="54" r="3.4" fill="#ffe9a8"/><circle cx="104" cy="54" r="3.4" fill="#ffe9a8"/>
      <path d="M20 150 L52 118 L74 140 L96 112 L124 140 L148 116 L176 150Z" fill="#5e451f"/>`;
  }
  return `<g transform="translate(95 88) scale(${s.toFixed(3)}) translate(-95 -88)">${body}${crown}</g>${sparkles}`;
}

export function creatureArt(card) {
  const [c0, c1, c2, c3] = SKIES[card.suit];
  const gid = `sky-${card.id.replace(/[^a-z0-9-]/gi, "")}`;
  const terrain = card.suit === "tide"
    ? `<path d="M0 128 q24 -14 48 0 t48 0 t48 0 t48 0 V160 H0Z" fill="#07304a" opacity=".55"/>`
    : card.suit === "gale"
      ? `<g fill="#ffffff" opacity=".5"><ellipse cx="38" cy="136" rx="42" ry="15"/><ellipse cx="104" cy="146" rx="52" ry="17"/><ellipse cx="164" cy="134" rx="40" ry="14"/></g>`
      : `<path d="M0 160 L34 112 L62 138 L96 104 L128 136 L158 110 L190 140 V160Z" fill="#1c1030" opacity=".5"/>`;
  return `<svg class="creature-art" viewBox="0 0 190 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${c0}"/><stop offset="42%" stop-color="${c1}"/>
      <stop offset="76%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/>
    </linearGradient></defs>
    <rect width="190" height="160" fill="url(#${gid})"/>
    <circle cx="152" cy="34" r="17" fill="#fff3d6" opacity=".92"/>
    <circle cx="152" cy="34" r="27" fill="#fff3d6" opacity=".22"/>
    <g fill="#ffffff" opacity=".75"><circle cx="26" cy="26" r="2"/><circle cx="58" cy="16" r="1.6"/><circle cx="118" cy="22" r="1.8"/><circle cx="84" cy="36" r="1.4"/></g>
    ${terrain}
    ${creature(card.suit, card.value)}
  </svg>`;
}

// Warden portraits: the same hooded silhouette, re-lit per Warden suit.
export function wardenPortrait(suit, size = 74) {
  const glow = { ember: "#ffb25e", gale: "#a78bfa", stone: "#f2c14e", tide: "#2ec4b6" }[suit] ?? "#ffb25e";
  return keeperPortrait(size).replaceAll("#ffb25e", glow);
}
