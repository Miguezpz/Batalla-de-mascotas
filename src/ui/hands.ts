import type { Attack } from '../data/attacks';

/**
 * Manos en SVG para el duelo de cada ronda, dibujadas de lado con
 * proporciones reales (4 dedos + pulgar, antebrazo, uñas y pliegues),
 * tomando como base una referencia de manos de piedra, papel y tijera.
 *
 * - Puño: los cuatro dedos doblados al frente y el pulgar cruzado encima.
 * - Papel: mano plana con los dedos juntos y el pulgar abierto hacia arriba.
 * - Tijera: dorso de la mano, índice y medio en V, anular y meñique doblados.
 * - Mano de apoyo (abajo): plana, palma arriba; la mano activa la golpea.
 *
 * La mano mira a la derecha; la del rival se refleja con CSS.
 */

const LINE = '#6b3622'; // contorno café, como en la referencia
const CREASE = '#b9714d'; // pliegues y nudillos
const SKIN = '#f8cba6';
const SHADE = '#eaa983';
const NAIL = '#fde3d2';

/** Dibuja piezas como una sola silueta: contorno y relleno encima. */
const blob = (parts: string, outline = 5) => `
  <g fill="${LINE}" stroke="${LINE}" stroke-width="${outline}" stroke-linejoin="round">${parts}</g>
  <g fill="${SKIN}">${parts}</g>`;

const creases = (d: string, width = 1.8) =>
  `<path d="${d}" fill="none" stroke="${CREASE}" stroke-width="${width}" stroke-linecap="round"/>`;

const nail = (cx: number, cy: number, angle = 0, rx = 4.5, ry = 3.4) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${angle} ${cx} ${cy})" fill="${NAIL}" stroke="${CREASE}" stroke-width="1.4"/>`;

/** Dedo estirado hacia la derecha desde (x, cy), girado `angle` grados. */
const finger = (x: number, cy: number, length: number, thick: number, angle = 0) =>
  `<rect x="${x}" y="${cy - thick / 2}" width="${length}" height="${thick}" rx="${thick / 2}" transform="rotate(${angle} ${x} ${cy})"/>`;

// Antebrazo de la mano activa: se angosta un poco hacia la muñeca.
const FOREARM = 'M0 40 L52 38 Q60 38 62 44 L62 74 Q60 80 52 80 L0 80 Z';

const PARTS: Record<Attack, string> = {
  // Puño visto de lado: nudillos arriba, dedos doblados al frente.
  piedra:
    blob(`
      <path d="${FOREARM}"/>
      <path d="M56 42 Q58 28 74 26 L104 24 Q116 24 118 34 L118 74 Q116 84 104 84 L68 84 Q56 82 56 72 Z"/>
      ${finger(98, 34, 30, 15)}${finger(98, 48, 31, 14)}${finger(98, 62, 29, 14)}${finger(98, 75, 24, 12)}`) +
    creases('M104 41 H124 M104 55 H125 M104 69 H122 M108 34 q-3 4 0 8 M108 48 q-3 4 0 7 M108 62 q-3 4 0 7') +
    creases('M62 52 Q74 46 84 50') +
    // Pulgar cruzado sobre el índice y el medio, con su uña.
    blob(`<rect x="74" y="38" width="48" height="15" rx="7.5" transform="rotate(13 80 45)"/>`, 4.5) +
    nail(114, 54, 13) +
    creases('M90 47 q4 4 2 9'),

  // Mano plana: dedos juntos hacia adelante, pulgar abierto hacia arriba.
  papel:
    blob(`
      <path d="${FOREARM}"/>
      <path d="M56 44 Q60 36 74 36 L100 38 Q108 40 108 48 L108 74 Q106 82 96 82 L68 82 Q56 80 56 72 Z"/>
      ${finger(96, 45, 52, 12, -3)}${finger(98, 56, 55, 12)}${finger(98, 67, 51, 11.5, 2)}${finger(96, 77, 42, 10, 5)}`) +
    blob(`<ellipse cx="74" cy="42" rx="12" ry="8"/><rect x="66" y="31" width="44" height="13" rx="6.5" transform="rotate(-36 70 38)"/>`, 4.5) +
    nail(101, 15, -36, 4.2, 3) +
    creases('M101 50 H146 M104 61 H150 M103 72 H144 M126 47 v-3 M132 58 v-3 M128 69 v-3') +
    creases('M66 70 Q80 60 94 66 M72 76 Q84 70 96 74') +
    creases('M54 46 q-2 14 0 28 M58 48 q-2 12 0 24', 1.5),

  // Dorso de la mano: índice y medio en V, anular y meñique doblados abajo.
  tijera:
    blob(`
      <path d="${FOREARM}"/>
      <path d="M56 44 Q60 36 74 36 L98 38 Q108 40 108 50 L108 74 Q106 82 96 82 L68 82 Q56 80 56 72 Z"/>
      ${finger(96, 47, 56, 12.5, -20)}${finger(98, 58, 54, 12.5, 3)}
      ${finger(96, 68, 22, 12)}${finger(94, 77, 18, 10)}`) +
    nail(144, 27, -20) +
    nail(146, 61, 3) +
    creases('M117 40 v-3 M125 59 v-3 M100 65 q6 0 12 3 M98 74 q6 0 10 2') +
    creases('M70 48 Q84 44 98 48 M72 58 Q84 56 96 58', 1.5),
};

/** Mano de apoyo: plana y de lado, con la palma hacia arriba. */
const SUPPORT =
  blob(`
    <path d="M0 92 L50 91 Q56 91 58 94 L58 106 Q56 110 50 110 L0 110 Z"/>
    <rect x="52" y="90" width="52" height="19" rx="9"/>
    ${finger(92, 99, 58, 11)}`) +
  blob(`<rect x="62" y="84" width="34" height="10" rx="5" transform="rotate(-6 64 89)"/>`, 4.5) +
  creases('M100 99 H146 M122 96 v-2 M66 100 Q78 97 90 100');

/** Puño de la manga en el color de cada jugador. */
const cuff = (x: number, y: number, w: number, h: number, color: string) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${color}" stroke="#111" stroke-width="3"/>
  <rect x="${x + w - 8}" y="${y + 4}" width="3.5" height="${h - 8}" rx="1.75" fill="#fff" opacity="0.45"/>`;

/** Una mano con sus tres formas; `data-shape` en el <svg> decide cuál se ve. */
export function handSvg(side: 'me' | 'rival'): string {
  const sleeve = side === 'me' ? '#c95bc9' : '#e0245e';
  return `
    <svg class="duel-hand duel-hand-${side}" viewBox="0 0 160 116" data-shape="piedra" aria-hidden="true">
      <defs>
        <filter id="hand-sh-${side}" x="-10%" y="-10%" width="130%" height="130%">
          <feOffset in="SourceAlpha" dx="3" dy="3" result="o"/><feFlood flood-color="#111" flood-opacity="0.3"/>
          <feComposite in2="o" operator="in"/>
          <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <g filter="url(#hand-sh-${side})">
        <g class="support">
          ${SUPPORT}
          <path d="M6 106 H48" stroke="${SHADE}" stroke-width="4" stroke-linecap="round"/>
          ${cuff(0, 88, 20, 26, sleeve)}
        </g>
        <g class="active">
          ${(Object.keys(PARTS) as Attack[])
            .map((a) => `<g class="shape shape-${a}">${PARTS[a]}</g>`)
            .join('')}
          <path d="M6 75 H50" stroke="${SHADE}" stroke-width="5" stroke-linecap="round"/>
          ${cuff(0, 35, 20, 48, sleeve)}
        </g>
      </g>
    </svg>`;
}
