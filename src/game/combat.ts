import { BEATS, type Attack } from '../data/attacks';
import type { Pet } from '../data/pets';
import type { Rng } from './placement';

export type Outcome = 'win' | 'lose' | 'tie';

export interface BattleResult {
  /** Resultado de cada ronda desde el punto de vista del jugador. */
  rounds: Outcome[];
  wins: number;
  losses: number;
  outcome: Outcome;
}

export function resolveRound(mine: Attack, theirs: Attack): Outcome {
  if (mine === theirs) return 'tie';
  return BEATS[mine] === theirs ? 'win' : 'lose';
}

/**
 * Compara los ataques ronda por ronda. El original recorría siempre 5 rondas
 * aunque cada mascota tiene 4 ataques; aquí se usa la longitud real.
 */
export function resolveBattle(mine: readonly Attack[], theirs: readonly Attack[]): BattleResult {
  if (mine.length !== theirs.length) {
    throw new Error('Los dos jugadores deben tener la misma cantidad de ataques');
  }
  const rounds = mine.map((a, i) => resolveRound(a, theirs[i]!));
  const wins = rounds.filter((r) => r === 'win').length;
  const losses = rounds.filter((r) => r === 'lose').length;
  const outcome: Outcome = wins > losses ? 'win' : wins < losses ? 'lose' : 'tie';
  return { rounds, wins, losses, outcome };
}

const FLIP: Record<Outcome, Outcome> = { win: 'lose', lose: 'win', tie: 'tie' };

/** El mismo combate visto desde el otro jugador. */
export function invertResult(r: BattleResult): BattleResult {
  return { rounds: r.rounds.map((o) => FLIP[o]), wins: r.losses, losses: r.wins, outcome: FLIP[r.outcome] };
}

/** ¿`order` usa exactamente los ataques de la mascota, cada uno una vez? */
export function isValidOrder(order: readonly unknown[], pet: Pet): order is Attack[] {
  if (order.length !== pet.attacks.length) return false;
  const remaining = [...pet.attacks];
  for (const a of order) {
    const i = remaining.indexOf(a as Attack);
    if (i === -1) return false;
    remaining.splice(i, 1);
  }
  return true;
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
