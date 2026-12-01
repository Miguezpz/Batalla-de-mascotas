import type { Attack } from '../data/attacks';
import type { Pet } from '../data/pets';
import { resolveBattle, shuffle } from '../game/combat';

/** La CPU juega sus ataques en un orden aleatorio, como en el original. */
export function cpuResolver(rival: Pet) {
  return async (order: Attack[]) => {
    const rivalOrder = shuffle(rival.attacks);
    return { rivalOrder, result: resolveBattle(order, rivalOrder) };
  };
}
