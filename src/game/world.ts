/**
 * Mundo lógico fijo. Todas las posiciones viven en estas coordenadas y el
 * canvas solo las escala al dibujar, así dos pantallas de distinto tamaño
 * ven exactamente el mismo mapa (lo que el multijugador original intentaba
 * resolver con regla de 3).
 *
 * Valores tomados de la versión original: anchoMaximoMapaCanvas = 600,
 * altoMaximoMapaCanvas = 445, tamano_imagen_mascota = 65, hitbox 30 %.
 */
export const WORLD = { width: 600, height: 445 } as const;
export const PET_SIZE = 65;
export const HITBOX_INSET = PET_SIZE * 0.3;
/** Píxeles del mundo por segundo. */
export const SPEED = 240;

export interface Vec {
  x: number;
  y: number;
}

export function clampToWorld(p: Vec): Vec {
  return {
    x: Math.min(Math.max(p.x, 0), WORLD.width - PET_SIZE),
    y: Math.min(Math.max(p.y, 0), WORLD.height - PET_SIZE),
  };
}
