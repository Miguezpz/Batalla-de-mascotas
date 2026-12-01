import type { Attack } from '../data/attacks';

/**
 * Manos dibujadas en SVG para el duelo de cada ronda.
 * La mano activa (arriba) golpea la palma de la otra mano (abajo) y al
 * tercer golpe muestra piedra, papel o tijera. La mano mira a la derecha;
 * la del rival se refleja con CSS.
 */

const SKIN = '#ffd2a8';
const INK = '#111';

/** Dedo como rectángulo redondeado que sale de la palma hacia la derecha. */
const finger = (y: number, length: number, angle = 0) =>
  `<rect x="50" y="${y}" width="${length}" height="10" rx="5" transform="rotate(${angle} 54 ${y + 5})"/>`;

const ROWS = [41, 52, 63, 74] as const; // índice, medio, anular, meñique
const curled = (y: number) => finger(y, 24);

const SHAPES: Record<Attack, string> = {
  // Puño: nudillos cortos y el pulgar encima.
  piedra: `
    <g class="fingers">${ROWS.map(curled).join('')}</g>
    <rect class="palm-back" x="16" y="40" width="48" height="44" rx="12"/>
    <rect x="28" y="33" width="34" height="11" rx="5.5"/>`,
  // Papel: los cuatro dedos estirados y el pulgar abierto.
  papel: `
    <g class="fingers">${finger(41, 56, -4)}${finger(52, 62)}${finger(63, 58, 2)}${finger(74, 48, 5)}</g>
    <rect x="30" y="34" width="30" height="11" rx="5.5" transform="rotate(-38 34 40)"/>
    <rect class="palm-back" x="16" y="40" width="48" height="44" rx="12"/>`,
  // Tijera: índice y medio estirados en V, los demás doblados.
  tijera: `
    <g class="fingers">${curled(63)}${curled(74)}${finger(52, 60, 9)}${finger(41, 60, -13)}</g>
    <rect class="palm-back" x="16" y="40" width="48" height="44" rx="12"/>
    <rect x="28" y="33" width="34" height="11" rx="5.5"/>`,
};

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
      <g filter="url(#hand-sh-${side})" stroke="${INK}" stroke-width="3" stroke-linejoin="round">
        <g class="support" fill="${SKIN}">
          <rect x="60" y="90" width="58" height="10" rx="5"/>
          <rect x="16" y="88" width="54" height="14" rx="7"/>
          <rect x="0" y="86" width="20" height="18" rx="3" fill="${sleeve}"/>
        </g>
        <g class="active">
          ${(Object.keys(SHAPES) as Attack[])
            .map((a) => `<g class="shape shape-${a}" fill="${SKIN}">${SHAPES[a]}</g>`)
            .join('')}
          <rect x="0" y="42" width="22" height="40" rx="3" fill="${sleeve}"/>
        </g>
      </g>
    </svg>`;
}
