/* =========================================================
   EduGame – NHÂN VẬT THÚ CƯNG HOẠT HÌNH SVG 2D/3D PASTEL (ES Module)
   5 loài (owl, cat, dog, bunny, dino), 6 biểu cảm (idle, happy, eating,
   sleep, bath, hungry) & 8 phụ kiện mặc trực tiếp lên nhân vật.
   ========================================================= */

function renderEyes(mood) {
  if (mood === 'sleep') {
    return `
      <path d="M84 114 Q94 123 104 114" fill="none" stroke="#5a4636" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M136 114 Q146 123 156 114" fill="none" stroke="#5a4636" stroke-width="4.5" stroke-linecap="round"/>
      <text x="174" y="76" font-size="22" font-weight="900" fill="#a78bfa" font-family="sans-serif">z</text>
      <text x="190" y="58" font-size="28" font-weight="900" fill="#8b5cf6" font-family="sans-serif">Z</text>
    `;
  }
  if (mood === 'happy' || mood === 'bath') {
    return `
      <path d="M84 116 Q94 103 104 116" fill="none" stroke="#5a4636" stroke-width="5" stroke-linecap="round"/>
      <path d="M136 116 Q146 103 156 116" fill="none" stroke="#5a4636" stroke-width="5" stroke-linecap="round"/>
    `;
  }
  const pupilDy = mood === 'hungry' ? 3 : 0;
  return `
    <g class="pet-eyes-blink">
      <circle cx="94" cy="112" r="12" fill="#4a3525"/>
      <circle cx="90" cy="${108 + pupilDy}" r="4.5" fill="#ffffff"/>
      <circle cx="99" cy="116" r="2.2" fill="#ffffff"/>
      <circle cx="146" cy="112" r="12" fill="#4a3525"/>
      <circle cx="142" cy="${108 + pupilDy}" r="4.5" fill="#ffffff"/>
      <circle cx="151" cy="116" r="2.2" fill="#ffffff"/>
    </g>
  `;
}

function renderMouth(type, mood) {
  if (type === 'owl') {
    if (mood === 'eating') {
      return `
        <polygon points="120,115 111,126 129,126" fill="#ff9f43" stroke="#5a4636" stroke-width="3" stroke-linejoin="round"/>
        <ellipse cx="120" cy="133" rx="9" ry="8" fill="#ff6b81" stroke="#5a4636" stroke-width="3"/>
      `;
    }
    return `<polygon points="120,116 111,126 120,134 129,126" fill="#ff9f43" stroke="#5a4636" stroke-width="3" stroke-linejoin="round"/>`;
  }
  const nose = type === 'dino'
    ? `<circle cx="114" cy="122" r="2.5" fill="#5a4636"/><circle cx="126" cy="122" r="2.5" fill="#5a4636"/>`
    : `<ellipse cx="120" cy="123" rx="6.5" ry="4.5" fill="${type === 'dog' ? '#5a4636' : '#ff7aa2'}"/>`;

  if (mood === 'eating') {
    return `${nose}<ellipse cx="120" cy="136" rx="11" ry="10" fill="#ff6b81" stroke="#5a4636" stroke-width="3.2"/>`;
  }
  if (mood === 'hungry') {
    return `${nose}<path d="M111 138 Q120 132 129 138" fill="none" stroke="#5a4636" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  if (mood === 'happy') {
    return `${nose}<path d="M108 131 Q120 146 132 131 Z" fill="#ff758f" stroke="#5a4636" stroke-width="3" stroke-linejoin="round"/>`;
  }
  return `${nose}<path d="M110 131 Q115 137 120 132 Q125 137 130 131" fill="none" stroke="#5a4636" stroke-width="3.5" stroke-linecap="round"/>`;
}

function renderAccessoryBack(acc) {
  if (acc !== 'wings') return '';
  return `
    <g class="pet-wings-anim">
      <ellipse cx="44" cy="134" rx="32" ry="22" transform="rotate(-18 44 134)" fill="#c4b5fd" stroke="#5a4636" stroke-width="3.5" opacity="0.92"/>
      <ellipse cx="196" cy="134" rx="32" ry="22" transform="rotate(18 196 134)" fill="#c4b5fd" stroke="#5a4636" stroke-width="3.5" opacity="0.92"/>
      <ellipse cx="52" cy="158" rx="22" ry="16" transform="rotate(-8 52 158)" fill="#f9a8d4" stroke="#5a4636" stroke-width="3.5" opacity="0.9"/>
      <ellipse cx="188" cy="158" rx="22" ry="16" transform="rotate(8 188 158)" fill="#f9a8d4" stroke="#5a4636" stroke-width="3.5" opacity="0.9"/>
    </g>
  `;
}

function renderAccessoryFront(acc) {
  switch (acc) {
    case 'bow':
      return `
        <g transform="translate(120,56)">
          <ellipse cx="-18" cy="0" rx="18" ry="12" fill="#ff758f" stroke="#5a4636" stroke-width="3.5"/>
          <ellipse cx="18" cy="0" rx="18" ry="12" fill="#ff758f" stroke="#5a4636" stroke-width="3.5"/>
          <circle cx="0" cy="0" r="8" fill="#ffb3c6" stroke="#5a4636" stroke-width="3.5"/>
        </g>`;
    case 'crown':
      return `
        <g transform="translate(120,46)">
          <polygon points="-28,16 -34,-12 -12,2 0,-18 12,2 34,-12 28,16" fill="#ffd43b" stroke="#5a4636" stroke-width="3.8" stroke-linejoin="round"/>
          <circle cx="0" cy="4" r="4.5" fill="#ff5c8a"/><circle cx="-16" cy="7" r="3.5" fill="#4ea8ff"/><circle cx="16" cy="7" r="3.5" fill="#52c468"/>
        </g>`;
    case 'hat':
      return `
        <g transform="translate(120,46)">
          <ellipse cx="0" cy="14" rx="42" ry="9" fill="#6366f1" stroke="#5a4636" stroke-width="3.8"/>
          <rect x="-24" y="-26" width="48" height="40" rx="8" fill="#818cf8" stroke="#5a4636" stroke-width="3.8"/>
          <rect x="-24" y="2" width="48" height="10" fill="#ffca3a" stroke="#5a4636" stroke-width="2.5"/>
          <text x="0" y="-4" text-anchor="middle" font-size="16">⭐</text>
        </g>`;
    case 'flower':
      return `
        <g transform="translate(160,64)">
          <circle cx="0" cy="-12" r="9" fill="#ff8fab" stroke="#5a4636" stroke-width="2.5"/>
          <circle cx="11" cy="-4" r="9" fill="#ff8fab" stroke="#5a4636" stroke-width="2.5"/>
          <circle cx="7" cy="9" r="9" fill="#ff8fab" stroke="#5a4636" stroke-width="2.5"/>
          <circle cx="-7" cy="9" r="9" fill="#ff8fab" stroke="#5a4636" stroke-width="2.5"/>
          <circle cx="-11" cy="-4" r="9" fill="#ff8fab" stroke="#5a4636" stroke-width="2.5"/>
          <circle cx="0" cy="0" r="8" fill="#ffe066" stroke="#5a4636" stroke-width="2.5"/>
        </g>`;
    case 'glasses':
      return `
        <g transform="translate(0,0)">
          <rect x="74" y="99" width="38" height="25" rx="11" fill="#1e293b" opacity="0.86" stroke="#ffca3a" stroke-width="4"/>
          <rect x="128" y="99" width="38" height="25" rx="11" fill="#1e293b" opacity="0.86" stroke="#ffca3a" stroke-width="4"/>
          <line x1="112" y1="110" x2="128" y2="110" stroke="#ffca3a" stroke-width="4.5"/>
          <line x1="82" y1="106" x2="94" y2="106" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
          <line x1="136" y1="106" x2="148" y2="106" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
        </g>`;
    case 'scarf':
      return `
        <g transform="translate(120,152)">
          <rect x="-42" y="-7" width="84" height="20" rx="10" fill="#ff595e" stroke="#5a4636" stroke-width="3.5"/>
          <rect x="-26" y="-7" width="12" height="20" fill="#ffca3a"/>
          <rect x="14" y="-7" width="12" height="20" fill="#ffca3a"/>
          <rect x="18" y="6" width="18" height="32" rx="7" fill="#ff595e" stroke="#5a4636" stroke-width="3.5"/>
          <rect x="18" y="20" width="18" height="8" fill="#ffca3a"/>
        </g>`;
    case 'headset':
      return `
        <g>
          <path d="M64 108 A56 56 0 0 1 176 108" fill="none" stroke="#06b6d4" stroke-width="9" stroke-linecap="round"/>
          <rect x="52" y="94" width="18" height="34" rx="9" fill="#ffca3a" stroke="#5a4636" stroke-width="3.5"/>
          <rect x="170" y="94" width="18" height="34" rx="9" fill="#ffca3a" stroke="#5a4636" stroke-width="3.5"/>
        </g>`;
    default:
      return '';
  }
}

function renderSpeciesBase(type, body, belly, accent) {
  switch (type) {
    case 'cat':
      return `
        <path d="M168 186 Q204 174 198 140" fill="none" stroke="${body}" stroke-width="14" stroke-linecap="round"/>
        <path d="M168 186 Q204 174 198 140" fill="none" stroke="#5a4636" stroke-width="4" stroke-linecap="round"/>
        <polygon points="68,94 74,44 108,74" fill="${body}" stroke="#5a4636" stroke-width="4.5" stroke-linejoin="round"/>
        <polygon points="78,84 82,58 100,74" fill="${accent}"/>
        <polygon points="172,94 166,44 132,74" fill="${body}" stroke="#5a4636" stroke-width="4.5" stroke-linejoin="round"/>
        <polygon points="162,84 158,58 140,74" fill="${accent}"/>
        <ellipse cx="120" cy="156" rx="54" ry="52" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="120" cy="164" rx="34" ry="34" fill="${belly}"/>
        <circle cx="120" cy="112" r="56" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <line x1="56" y1="118" x2="76" y2="122" stroke="#5a4636" stroke-width="3" stroke-linecap="round"/>
        <line x1="56" y1="130" x2="76" y2="128" stroke="#5a4636" stroke-width="3" stroke-linecap="round"/>
        <line x1="184" y1="118" x2="164" y2="122" stroke="#5a4636" stroke-width="3" stroke-linecap="round"/>
        <line x1="184" y1="130" x2="164" y2="128" stroke="#5a4636" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="92" cy="204" rx="16" ry="11" fill="${belly}" stroke="#5a4636" stroke-width="4"/>
        <ellipse cx="148" cy="204" rx="16" ry="11" fill="${belly}" stroke="#5a4636" stroke-width="4"/>
      `;
    case 'dog':
      return `
        <path d="M168 182 Q198 164 190 144" fill="none" stroke="${accent}" stroke-width="13" stroke-linecap="round"/>
        <ellipse cx="64" cy="112" rx="18" ry="36" transform="rotate(14 64 112)" fill="${accent}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="176" cy="112" rx="18" ry="36" transform="rotate(-14 176 112)" fill="${accent}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="120" cy="158" rx="54" ry="50" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="120" cy="166" rx="34" ry="32" fill="${belly}"/>
        <circle cx="120" cy="112" r="56" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="94" cy="110" rx="22" ry="19" fill="${accent}" opacity="0.5"/>
        <ellipse cx="120" cy="128" rx="26" ry="18" fill="${belly}"/>
        <ellipse cx="92" cy="204" rx="16" ry="11" fill="${belly}" stroke="#5a4636" stroke-width="4"/>
        <ellipse cx="148" cy="204" rx="16" ry="11" fill="${belly}" stroke="#5a4636" stroke-width="4"/>
      `;
    case 'bunny':
      return `
        <ellipse cx="94" cy="48" rx="16" ry="42" transform="rotate(-10 94 48)" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="94" cy="50" rx="8" ry="28" transform="rotate(-10 94 50)" fill="${accent}"/>
        <ellipse cx="146" cy="48" rx="16" ry="42" transform="rotate(10 146 48)" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="146" cy="50" rx="8" ry="28" transform="rotate(10 146 50)" fill="${accent}"/>
        <circle cx="176" cy="182" r="15" fill="#ffffff" stroke="#5a4636" stroke-width="4"/>
        <ellipse cx="120" cy="158" rx="52" ry="50" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="120" cy="166" rx="32" ry="32" fill="${belly}"/>
        <circle cx="120" cy="114" r="54" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="92" cy="204" rx="17" ry="11" fill="${belly}" stroke="#5a4636" stroke-width="4"/>
        <ellipse cx="148" cy="204" rx="17" ry="11" fill="${belly}" stroke="#5a4636" stroke-width="4"/>
      `;
    case 'dino':
      return `
        <polygon points="104,54 116,38 126,56" fill="${accent}" stroke="#5a4636" stroke-width="3.5" stroke-linejoin="round"/>
        <polygon points="126,56 142,42 146,64" fill="${accent}" stroke="#5a4636" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M164 176 Q204 188 202 154 Q188 158 172 154 Z" fill="${body}" stroke="#5a4636" stroke-width="4"/>
        <ellipse cx="120" cy="156" rx="56" ry="52" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="120" cy="164" rx="36" ry="34" fill="${belly}"/>
        <ellipse cx="120" cy="110" rx="58" ry="52" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="90" cy="204" rx="18" ry="11" fill="${body}" stroke="#5a4636" stroke-width="4"/>
        <ellipse cx="150" cy="204" rx="18" ry="11" fill="${body}" stroke="#5a4636" stroke-width="4"/>
      `;
    case 'owl':
    default:
      return `
        <ellipse cx="64" cy="154" rx="20" ry="34" transform="rotate(16 64 154)" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="176" cy="154" rx="20" ry="34" transform="rotate(-16 176 154)" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <polygon points="74,82 78,52 104,72" fill="${body}" stroke="#5a4636" stroke-width="4.5" stroke-linejoin="round"/>
        <polygon points="166,82 162,52 136,72" fill="${body}" stroke="#5a4636" stroke-width="4.5" stroke-linejoin="round"/>
        <ellipse cx="120" cy="144" rx="60" ry="64" fill="${body}" stroke="#5a4636" stroke-width="4.5"/>
        <ellipse cx="120" cy="166" rx="40" ry="36" fill="${belly}"/>
        <path d="M74 110 C74 78 112 76 120 96 C128 76 166 78 166 110 C166 138 140 144 120 144 C100 144 74 138 74 110 Z" fill="${belly}" stroke="#d9a066" stroke-width="2.5"/>
        <ellipse cx="96" cy="206" rx="14" ry="8" fill="#ff9f43" stroke="#5a4636" stroke-width="3.5"/>
        <ellipse cx="144" cy="206" rx="14" ry="8" fill="#ff9f43" stroke="#5a4636" stroke-width="3.5"/>
      `;
  }
}

export function renderPetSvg({ def, mood = 'idle', accessory = '', level = 1 }) {
  const aura = level >= 6
    ? `<circle cx="120" cy="130" r="96" fill="url(#petAura)" opacity="0.65"/>`
    : '';
  const sparkles = level >= 3
    ? `<text x="26" y="72" font-size="22">✨</text><text x="192" y="84" font-size="20">⭐</text>`
    : '';
  const cheeks = `
    <ellipse cx="78" cy="126" rx="10" ry="6" fill="#ff8fab" opacity="0.58"/>
    <ellipse cx="162" cy="126" rx="10" ry="6" fill="#ff8fab" opacity="0.58"/>
  `;
  return `
    <svg viewBox="0 0 240 230" class="pet-svg-char" aria-hidden="true">
      <defs>
        <radialGradient id="petAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fff3b0" stop-opacity="0.9"/>
          <stop offset="100%" stop-color="#fff3b0" stop-opacity="0"/>
        </radialGradient>
      </defs>
      ${aura}
      <ellipse cx="120" cy="214" rx="56" ry="10" fill="rgba(74,59,47,0.14)"/>
      ${renderAccessoryBack(accessory)}
      ${renderSpeciesBase(def.id, def.body, def.belly, def.accent)}
      ${cheeks}
      ${renderEyes(mood)}
      ${renderMouth(def.id, mood)}
      ${renderAccessoryFront(accessory)}
      ${sparkles}
    </svg>
  `;
}
