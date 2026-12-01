export const ATTACKS = ['piedra', 'papel', 'tijera'] as const;
export type Attack = (typeof ATTACKS)[number];

export function isAttack(value: unknown): value is Attack {
  return typeof value === 'string' && (ATTACKS as readonly string[]).includes(value);
}

/** Qué ataque vence a cuál: piedra > tijera > papel > piedra. */
export const BEATS: Record<Attack, Attack> = {
  piedra: 'tijera',
  tijera: 'papel',
  papel: 'piedra',
};
