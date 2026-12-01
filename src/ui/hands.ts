import type { Attack } from '../data/attacks';

/**
 * Manos cartoon en SVG para el duelo de cada ronda.
 *
 * Estilo (tomado de las convenciones de mano cartoon):
 * - 3 dedos + pulgar, gorditos y con la punta más ancha que la base.
 * - Palma cuadrada pero blanda, un poco más angosta en la muñeca.
 * - Una sola silueta con contorno grueso: cada pieza se dibuja primero
 *   en negro con trazo ancho y luego en piel encima, así las piezas se
 *   funden y solo quedan líneas negras en el borde y entre los dedos.
 * - Nudillos marcados solo en el puño (es la pose con tensión).
 * - Puño de manga redondo, en el color de cada jugador.
 *
 * La mano mira a la derecha; la del rival se refleja con CSS.
 * La mano activa (arriba) golpea la palma de la otra (abajo).
 */

const INK = '#111';
const SKIN = '#ffd2a8';
const SHADE = '#f3b37f';
const OUTLINE = 7;

/** Dedo estirado: base angosta y punta redonda más gorda. */
const finger = (cy: number, length: number, angle = 0) => `
  <g transform="rotate(${angle} 60 ${cy})">
    <rect x="56" y="${cy - 6}" width="${length - 4}" height="12" rx="6"/>
    <circle cx="${56 + length - 8}" cy="${cy}" r="7.5"/>
  </g>`;

/** Dedo doblado: un nudillo redondo al frente del puño. */
const knuckle = (cy: number) => `<rect x="56" y="${cy - 7.5}" width="26" height="15" rx="7.5"/>`;

/** Pulgar recogido sobre el puño, con la punta gruesa. */
const tuckedThumb = `
  <rect x="34" y="25" width="36" height="12" rx="6"/>
  <circle cx="68" cy="31" r="7.5"/>`;

const PALM = 'M24 44 Q24 37 32 36 L58 34 Q68 34 68 43 L68 72 Q68 80 58 80 L32 78 Q24 77 24 71 Z';
const CUFF_ACTIVE = { x: 6, y: 34, w: 24, h: 46 };
const CUFF_SUPPORT = { x: 4, y: 85, w: 24, h: 20 };

// Centros de los 3 dedos (de arriba abajo), separados para que entre
// ellos quede una línea negra del contorno.
const F1 = 42;
const F2 = 57;
const F3 = 72;

/** Dibuja piezas como una sola silueta: contorno negro y relleno encima. */
const blob = (parts: string, fill = SKIN) => `
  <g fill="${INK}" stroke="${INK}" stroke-width="${OUTLINE}" stroke-linejoin="round">${parts}</g>
  <g fill="${fill}">${parts}</g>`;

// El pulgar va encima con su propio contorno para que se lea sobre la palma.
const PARTS: Record<Attack, string> = {
  piedra: blob(`<path d="${PALM}"/>${knuckle(F1)}${knuckle(F2)}${knuckle(F3)}`) + blob(tuckedThumb),
  papel: blob(`
    <path d="${PALM}"/>
    ${finger(F1, 46, -7)}${finger(F2, 52)}${finger(F3, 44, 7)}
    <g transform="rotate(-50 40 36)">
      <rect x="36" y="30" width="26" height="12" rx="6"/>
      <circle cx="60" cy="36" r="7.5"/>
    </g>`),
  tijera:
    blob(`<path d="${PALM}"/>${knuckle(F3)}${finger(F2, 54, 4)}${finger(F1, 52, -17)}`) +
    blob(`<rect x="34" y="27" width="28" height="12" rx="6"/><circle cx="60" cy="33" r="7.5"/>`),
};

/** Detalles interiores: sombra, brillo y nudillos (solo en el puño). */
const SHADING = `
  <path d="M31 72 Q46 77 62 73" fill="none" stroke="${SHADE}" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="35" cy="45" rx="4.5" ry="2.6" fill="#fff" opacity="0.85"/>`;
const DETAILS: Record<Attack, string> = {
  piedra: `${SHADING}
    <g fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round">
      <path d="M71 ${F1 - 3} q3 3 0 6 M71 ${F2 - 3} q3 3 0 6 M71 ${F3 - 3} q3 3 0 6"/>
    </g>`,
  papel: SHADING,
  tijera: `${SHADING}
    <path d="M71 ${F3 - 3} q3 3 0 6" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
};

/** Puño de la manga: redondo, con una franja clara. */
const cuff = (c: { x: number; y: number; w: number; h: number }, color: string) => `
  <rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="8" fill="${color}" stroke="${INK}" stroke-width="3.5"/>
  <rect x="${c.x + c.w - 9}" y="${c.y + 5}" width="4" height="${c.h - 10}" rx="2" fill="#fff" opacity="0.45"/>`;

/** Mano de apoyo: plana, de lado, con el pulgar asomando arriba. */
const SUPPORT_PARTS = `
  <rect x="20" y="88" width="56" height="15" rx="7.5"/>
  <rect x="60" y="90" width="56" height="11" rx="5.5"/>
  <circle cx="112" cy="95.5" r="6.5"/>
  <ellipse cx="58" cy="88" rx="9" ry="5" transform="rotate(-20 58 88)"/>`;

/** Una mano con sus tres formas; `data-shape` en el <svg> decide cuál se ve. */
export function handSvg(side: 'me' | 'rival'): string {
  const sleeve = side === 'me' ? '#c95bc9' : '#e0245e';
  return `
    <svg class="duel-hand duel-hand-${side}" viewBox="0 0 140 112" data-shape="piedra" aria-hidden="true">
      <defs>
        <filter id="hand-sh-${side}" x="-10%" y="-10%" width="130%" height="130%">
          <feOffset in="SourceAlpha" dx="3" dy="3" result="o"/><feFlood flood-color="${INK}"/>
          <feComposite in2="o" operator="in"/>
          <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <g filter="url(#hand-sh-${side})">
        <g class="support">
          ${blob(SUPPORT_PARTS)}
          <path d="M28 99 Q50 102 72 99" fill="none" stroke="${SHADE}" stroke-width="4" stroke-linecap="round"/>
          ${cuff(CUFF_SUPPORT, sleeve)}
        </g>
        <g class="active">
          ${(Object.keys(PARTS) as Attack[])
            .map((a) => `<g class="shape shape-${a}">${PARTS[a]}${DETAILS[a]}</g>`)
            .join('')}
          ${cuff(CUFF_ACTIVE, sleeve)}
        </g>
      </g>
    </svg>`;
}
