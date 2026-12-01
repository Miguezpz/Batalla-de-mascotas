import { describe, expect, it } from 'vitest';
import { normalizeCode, parseClientMessage } from '../shared/protocol';

describe('parseClientMessage', () => {
  it('acepta mensajes válidos', () => {
    expect(parseClientMessage('{"type":"quick","pet":"luna"}')).toEqual({ type: 'quick', pet: 'luna' });
    expect(parseClientMessage('{"type":"join","pet":"oreo","code":"ABCD"}')).toEqual({ type: 'join', pet: 'oreo', code: 'ABCD' });
    // La coordenada 0 es válida (en el original `|| ''` la convertía en texto vacío).
    expect(parseClientMessage('{"type":"move","x":0,"y":0}')).toEqual({ type: 'move', x: 0, y: 0 });
  });

  it('rechaza mensajes inválidos', () => {
    for (const raw of [
      'no es json',
      'null',
      '{"type":"quick","pet":"godzilla"}',
      '{"type":"join","pet":"oreo","code":"ab"}',
      '{"type":"move","x":"10","y":5}',
      '{"type":"attacks","order":["piedra","bomba"]}',
      '{"type":"hackear"}',
    ]) {
      expect(parseClientMessage(raw)).toBeNull();
    }
  });
});

describe('normalizeCode', () => {
  it('deja solo letras mayúsculas, máximo 4', () => {
    expect(normalizeCode(' ab-c1dE ')).toBe('ABCD');
  });
});
