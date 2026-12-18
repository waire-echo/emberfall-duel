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
