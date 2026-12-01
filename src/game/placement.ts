import { overlaps, petRect } from './collision';
import { HITBOX_INSET, PET_SIZE, WORLD, type Vec } from './world';

export type Rng = () => number;

/**
 * Reparte `count` mascotas en el mapa sin que se encimen, dejando un margen
 * entre ellas. Es la idea de `revisar_y_evitar_colisiones_aleatorias` del
 * original, pero coloca una por una y tiene un límite de intentos, así que
 * nunca se queda en un ciclo infinito.
 */
export function placePets(count: number, rng: Rng = Math.random, gap = HITBOX_INSET): Vec[] {
  const maxRestarts = 200;
  const triesPerPet = 100;

  for (let restart = 0; restart < maxRestarts; restart++) {
    const placed: Vec[] = [];

    while (placed.length < count) {
      let spot: Vec | null = null;
      for (let t = 0; t < triesPerPet && !spot; t++) {
        const candidate = {
          x: Math.floor(rng() * (WORLD.width - PET_SIZE + 1)),
          y: Math.floor(rng() * (WORLD.height - PET_SIZE + 1)),
        };
        const free = placed.every((p) => !overlaps(petRect(candidate, gap), petRect(p, gap)));
        if (free) spot = candidate;
      }
      if (!spot) break;
      placed.push(spot);
    }

    if (placed.length === count) return placed;
  }

  throw new Error(`No caben ${count} mascotas en el mapa`);
}
