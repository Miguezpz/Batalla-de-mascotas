import { isAttack, type Attack } from '../src/data/attacks';
import { isPetId, type PetId } from '../src/data/pets';
import type { BattleResult } from '../src/game/combat';
import type { Vec } from '../src/game/world';

/** Mensajes del navegador al servidor. */
export type ClientMessage =
  | { type: 'quick'; pet: PetId }
  | { type: 'create'; pet: PetId }
  | { type: 'join'; pet: PetId; code: string }
  | { type: 'move'; x: number; y: number }
  | { type: 'attacks'; order: Attack[] }
  | { type: 'rematch' }
  | { type: 'leave' };

/** Mensajes del servidor al navegador. */
export type ServerMessage =
  | { type: 'waiting'; code: string | null }
  | { type: 'error'; message: string }
  | { type: 'start'; you: { pet: PetId; pos: Vec }; rival: { pet: PetId; pos: Vec } }
  | { type: 'rivalMove'; x: number; y: number }
  | { type: 'encounter' }
  | { type: 'rivalReady' }
  | { type: 'result'; rivalOrder: Attack[]; result: BattleResult }
  | { type: 'rematchRequested' }
  | { type: 'rivalLeft' };

export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const CODE_LENGTH = 4;

export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z]/g, '').slice(0, CODE_LENGTH);
}

const isCode = (v: unknown): v is string =>
  typeof v === 'string' && v.length === CODE_LENGTH && [...v].every((c) => CODE_ALPHABET.includes(c));

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Valida lo que manda un cliente; cualquier cosa rara devuelve null. */
export function parseClientMessage(raw: string): ClientMessage | null {
  let m: unknown;
  try {
    m = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof m !== 'object' || m === null) return null;
  const msg = m as Record<string, unknown>;

  switch (msg.type) {
    case 'quick':
    case 'create':
      return isPetId(msg.pet) ? { type: msg.type, pet: msg.pet } : null;
    case 'join':
      return isPetId(msg.pet) && isCode(msg.code) ? { type: 'join', pet: msg.pet, code: msg.code } : null;
    case 'move':
      return isNum(msg.x) && isNum(msg.y) ? { type: 'move', x: msg.x, y: msg.y } : null;
    case 'attacks':
      return Array.isArray(msg.order) && msg.order.every(isAttack) ? { type: 'attacks', order: msg.order } : null;
    case 'rematch':
    case 'leave':
      return { type: msg.type };
    default:
      return null;
  }
}
