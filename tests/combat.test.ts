import { describe, expect, it } from 'vitest';
import { invertResult, isValidOrder, resolveBattle, resolveRound, shuffle } from '../src/game/combat';
import { getPet } from '../src/data/pets';

describe('resolveRound', () => {
  it('piedra vence a tijera, tijera a papel, papel a piedra', () => {
    expect(resolveRound('piedra', 'tijera')).toBe('win');
    expect(resolveRound('tijera', 'papel')).toBe('win');
    expect(resolveRound('papel', 'piedra')).toBe('win');
    expect(resolveRound('tijera', 'piedra')).toBe('lose');
    expect(resolveRound('papel', 'papel')).toBe('tie');
  });
});

describe('resolveBattle', () => {
  it('cuenta victorias y derrotas con la cantidad real de ataques (4, no 5)', () => {
    const r = resolveBattle(['piedra', 'piedra', 'papel', 'tijera'], ['tijera', 'papel', 'papel', 'piedra']);
    expect(r.rounds).toEqual(['win', 'lose', 'tie', 'lose']);
    expect(r).toMatchObject({ wins: 1, losses: 2, outcome: 'lose' });
  });

  it('empate cuando las victorias son iguales', () => {
    expect(resolveBattle(['piedra', 'papel'], ['tijera', 'tijera']).outcome).toBe('tie');
  });

  it('rechaza listas de distinto largo', () => {
    expect(() => resolveBattle(['piedra'], ['piedra', 'papel'])).toThrow();
  });

  it('invertResult da el mismo combate visto por el rival', () => {
    const a = ['piedra', 'papel', 'tijera', 'piedra'] as const;
    const b = ['tijera', 'tijera', 'tijera', 'papel'] as const;
    expect(invertResult(resolveBattle(a, b))).toEqual(resolveBattle(b, a));
  });
});

describe('isValidOrder', () => {
  const peluchin = getPet('peluchin'); // piedra, piedra, papel, tijera
  it('acepta cualquier orden de los mismos ataques', () => {
    expect(isValidOrder(['tijera', 'piedra', 'papel', 'piedra'], peluchin)).toBe(true);
  });
  it('rechaza ataques que la mascota no tiene o repetidos de más', () => {
    expect(isValidOrder(['piedra', 'piedra', 'piedra', 'tijera'], peluchin)).toBe(false);
    expect(isValidOrder(['piedra', 'papel', 'tijera'], peluchin)).toBe(false);
    expect(isValidOrder(['piedra', 'piedra', 'papel', 'lanzallamas'], peluchin)).toBe(false);
  });
});

describe('shuffle', () => {
  it('conserva los mismos elementos', () => {
    const items = ['piedra', 'piedra', 'papel', 'tijera'];
    expect(shuffle(items).sort()).toEqual([...items].sort());
  });
});
