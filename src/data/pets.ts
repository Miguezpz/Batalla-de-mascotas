import type { Attack } from './attacks';

export const PET_IDS = ['peluchin', 'sazu', 'aren', 'luna', 'oreo', 'guero'] as const;
export type PetId = (typeof PET_IDS)[number];

export interface Pet {
  readonly id: PetId;
  readonly name: string;
  readonly attacks: readonly Attack[];
}

// Los mismos tres juegos de ataques que en la versión original (rama main).
const SET_PIEDRA: readonly Attack[] = ['piedra', 'piedra', 'papel', 'tijera'];
const SET_PAPEL: readonly Attack[] = ['papel', 'papel', 'tijera', 'piedra'];
const SET_TIJERA: readonly Attack[] = ['tijera', 'tijera', 'piedra', 'papel'];

export const PETS: readonly Pet[] = [
  { id: 'peluchin', name: 'Peluchin', attacks: SET_PIEDRA },
  { id: 'sazu', name: 'Sazu', attacks: SET_PIEDRA },
  { id: 'aren', name: 'Aren', attacks: SET_PAPEL },
  { id: 'luna', name: 'Luna', attacks: SET_PAPEL },
  { id: 'oreo', name: 'Oreo', attacks: SET_TIJERA },
  { id: 'guero', name: 'Güero', attacks: SET_TIJERA },
];

export function isPetId(value: unknown): value is PetId {
  return typeof value === 'string' && (PET_IDS as readonly string[]).includes(value);
}

export function getPet(id: PetId): Pet {
  const pet = PETS.find((p) => p.id === id);
  if (!pet) throw new Error(`Mascota desconocida: ${id}`);
  return pet;
}
