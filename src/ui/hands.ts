import type { Attack } from '../data/attacks';

/**
 * Manos simples, vistas de perfil por el lado del pulgar, para el duelo.
 *
 * Reglas de anatomía que siguen:
 * - El dedo medio mide lo mismo que la palma; la mano completa ≈ 2 palmas.
 * - De perfil los cuatro dedos quedan uno detrás de otro: se ven como una
 *   sola banda, y solo asoma la punta del medio (el más largo).
 * - El pulgar nace abajo, cerca de la muñeca, con una base gruesa, y sale
 *   en ángulo distinto al de los dedos.
 * - Puño: una caja redondeada; el índice doblado forma el frente y el
 *   pulgar cruza por encima de la parte media del índice.
 *
 * La mano mira a la derecha; la del rival se refleja con CSS.
 */

const INK = '#111';
const SKIN = '#f9cfac';
const SHADE = '#eeae86';
const LINE = '#c27f5c'; // pliegues, más suaves que el contorno

/** Contorno grueso y relleno encima: las piezas se funden en una silueta. */
const blob = (parts: string) => `
  <g fill="${INK}" stroke="${INK}" stroke-width="5" stroke-linejoin="round">${parts}</g>
  <g fill="${SKIN}">${parts}</g>`;

const crease = (d: string) =>
  `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/>`;

/**
 * Dedo (o pulgar) que sale de (x, y) hacia la derecha, girado `angle`°,
 * de grosor `base` en la raíz y `tip` en la punta redonda.
 */
function digit(x: number, y: number, length: number, base: number, tip: number, angle = 0): string {
  const r = tip / 2;
  const b = base / 2;
  const end = x + length - r;
  // Punta y raíz redondas: la raíz se ve como el músculo del pulgar.
  const d = `M${x} ${y - b} L${end} ${y - r} A${r} ${r} 0 0 1 ${end} ${y + r} L${x} ${y + b} A${b} ${b} 0 0 1 ${x} ${y - b} Z`;
  return `<path d="${d}" transform="rotate(${angle} ${x} ${y})"/>`;
}

// Antebrazo hasta la muñeca (x ≈ 50).
const FOREARM = 'M0 52 L50 50 L50 82 L0 82 Z';
// Palma de perfil: más gruesa en la base del pulgar.
const PALM = 'M46 52 Q52 46 64 46 L84 50 Q90 52 90 58 L90 76 Q88 84 78 84 L52 84 Q46 84 46 78 Z';

const PARTS: Record<Attack, string> = {
  // Papel: dedos juntos hacia adelante y el pulgar abierto hacia arriba.
  papel:
    blob(`
      <path d="${FOREARM}"/><path d="${PALM}"/>
      ${digit(84, 66, 48, 18, 12, 1)}
      ${digit(84, 63, 44, 16, 12, -1)}
      ${digit(56, 54, 38, 15, 11, -38)}`) +
    crease('M118 63.5 q4 1 9 0.5') +
    crease('M62 56 q8 4 18 2'),

  // Piedra: el puño es más ancho que la muñeca; de frente se ven los
  // dedos doblados y el pulgar va encima, apuntando hacia adelante.
  piedra:
    blob(`
      <path d="${FOREARM}"/>
      <path d="M48 56 Q50 40 66 38 L92 38 Q112 39 112 60 Q112 86 92 86 L56 86 Q48 86 48 78 Z"/>`) +
    crease('M99 63 Q106 65 111 63 M97 75 Q104 77 109 75') +
    blob(digit(60, 48, 46, 18, 13, 7)) +
    crease('M70 44 q4 4 3 10'),

  // Tijera: índice y medio estirados en V, anular y meñique doblados.
  tijera:
    blob(`
      <path d="${FOREARM}"/>
      <path d="M46 52 Q52 46 64 46 L84 50 Q92 52 92 60 L92 70 Q100 72 100 78 Q98 86 88 85 L52 84 Q46 84 46 78 Z"/>
      ${digit(84, 56, 46, 14, 11, -14)}
      ${digit(86, 68, 48, 14, 11, 9)}`) +
    crease('M93 75 q3 3 2 7') +
    blob(digit(58, 58, 38, 15, 11, 24)),
};

/** Mano de apoyo: abierta y plana, palma arriba, también de perfil. */
const SUPPORT =
  blob(`
    <path d="M0 90 L50 89 L50 106 L0 106 Z"/>
    <path d="M46 90 Q50 88 58 88 L86 90 Q92 91 92 96 L92 102 Q90 107 82 107 L50 107 Q46 107 46 102 Z"/>
    ${digit(86, 98, 50, 14, 10)}`) +
  crease('M120 98 q4 0.5 8 0');

/** Puño de la manga en el color de cada jugador. */
const cuff = (x: number, y: number, w: number, h: number, color: string) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${color}" stroke="${INK}" stroke-width="3"/>
  <rect x="${x + w - 8}" y="${y + 4}" width="3.5" height="${h - 8}" rx="1.75" fill="#fff" opacity="0.45"/>`;

/** Una mano con sus tres formas; `data-shape` en el <svg> decide cuál se ve. */
export function handSvg(side: 'me' | 'rival'): string {
  const sleeve = side === 'me' ? '#c95bc9' : '#e0245e';
  return `
    <svg class="duel-hand duel-hand-${side}" viewBox="0 0 160 116" data-shape="piedra" aria-hidden="true">
      <defs>
        <filter id="hand-sh-${side}" x="-10%" y="-10%" width="130%" height="130%">
          <feOffset in="SourceAlpha" dx="3" dy="3" result="o"/><feFlood flood-color="${INK}"/>
          <feComposite in2="o" operator="in"/>
          <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <g filter="url(#hand-sh-${side})">
        <g class="support">
          ${SUPPORT}
          <path d="M6 103 H44" stroke="${SHADE}" stroke-width="4" stroke-linecap="round"/>
          ${cuff(0, 86, 20, 24, sleeve)}
        </g>
        <g class="active">
          ${(Object.keys(PARTS) as Attack[])
            .map((a) => `<g class="shape shape-${a}">${PARTS[a]}</g>`)
            .join('')}
          <path d="M6 78 H44" stroke="${SHADE}" stroke-width="5" stroke-linecap="round"/>
          ${cuff(0, 48, 20, 38, sleeve)}
        </g>
      </g>
    </svg>`;
}
