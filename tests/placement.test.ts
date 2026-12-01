import { describe, expect, it } from 'vitest';
import { overlaps, petRect, touches } from '../src/game/collision';
import { placePets } from '../src/game/placement';
import { HITBOX_INSET, PET_SIZE, WORLD } from '../src/game/world';

describe('touches', () => {
  it('detecta el choque solo dentro de la hitbox reducida', () => {
    expect(touches({ x: 0, y: 0 }, { x: 30, y: 30 })).toBe(true);
    expect(touches({ x: 0, y: 0 }, { x: PET_SIZE - HITBOX_INSET + 1, y: 0 })).toBe(false);
  });
});

describe('placePets', () => {
  it('nunca encima mascotas y las deja dentro del mapa', () => {
    for (let run = 0; run < 300; run++) {
      const spots = placePets(6);
      expect(spots).toHaveLength(6);
      for (const s of spots) {
        expect(s.x).toBeGreaterThanOrEqual(0);
        expect(s.y).toBeGreaterThanOrEqual(0);
        expect(s.x).toBeLessThanOrEqual(WORLD.width - PET_SIZE);
        expect(s.y).toBeLessThanOrEqual(WORLD.height - PET_SIZE);
      }
      for (let i = 0; i < spots.length; i++) {
        for (let k = i + 1; k < spots.length; k++) {
          expect(overlaps(petRect(spots[i]!), petRect(spots[k]!))).toBe(false);
        }
      }
    }
  });

  it('termina con error en vez de quedarse en un ciclo infinito', () => {
    expect(() => placePets(500)).toThrow(/No caben/);
  });
});
