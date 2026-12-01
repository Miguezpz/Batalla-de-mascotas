import { HITBOX_INSET, PET_SIZE, type Vec } from './world';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Rectángulo de una mascota; `grow` > 0 lo agranda y < 0 lo encoge por cada lado. */
export function petRect(p: Vec, grow = 0): Rect {
  return { x: p.x - grow, y: p.y - grow, w: PET_SIZE + 2 * grow, h: PET_SIZE + 2 * grow };
}

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/**
 * ¿El jugador tocó al enemigo? Igual que `detectarColision` del original:
 * el enemigo usa una hitbox reducida para que el choque se sienta justo.
 */
export function touches(player: Vec, enemy: Vec): boolean {
  return overlaps(petRect(player), petRect(enemy, -HITBOX_INSET));
}
