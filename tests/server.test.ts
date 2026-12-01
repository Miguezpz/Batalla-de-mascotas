import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { WebSocket } from 'ws';
import { createGameServer } from '../server/index';
import type { ClientMessage, ServerMessage } from '../shared/protocol';

let url = '';
const game = createGameServer();

beforeAll(async () => {
  await new Promise<void>((r) => game.server.listen(0, r));
  url = `ws://localhost:${(game.server.address() as AddressInfo).port}/ws`;
});
afterAll(async () => {
  game.wss.clients.forEach((c) => c.terminate());
  await new Promise((r) => game.server.close(r));
});

/** Cliente de prueba que guarda los mensajes y permite esperar uno. */
async function client() {
  const ws = new WebSocket(url);
  const inbox: ServerMessage[] = [];
  const waiters: { type: string; resolve: (m: ServerMessage) => void }[] = [];
  ws.on('message', (d) => {
    const msg = JSON.parse(String(d)) as ServerMessage;
    const i = waiters.findIndex((w) => w.type === msg.type);
    if (i >= 0) waiters.splice(i, 1)[0]!.resolve(msg);
    else inbox.push(msg);
  });
  await new Promise((r) => ws.once('open', r));
  return {
    send: (m: ClientMessage) => ws.send(JSON.stringify(m)),
    next: <T extends ServerMessage['type']>(type: T) =>
      new Promise<Extract<ServerMessage, { type: T }>>((resolve) => {
        const i = inbox.findIndex((m) => m.type === type);
        if (i >= 0) return resolve(inbox.splice(i, 1)[0] as Extract<ServerMessage, { type: T }>);
        waiters.push({ type, resolve: resolve as (m: ServerMessage) => void });
      }),
    close: () => ws.close(),
  };
}

describe('servidor multijugador', () => {
  it('empareja por código, detecta el encuentro y ambos ven el mismo combate', async () => {
    const a = await client();
    const b = await client();

    a.send({ type: 'create', pet: 'oreo' });
    const { code } = await a.next('waiting');
    expect(code).toMatch(/^[A-Z]{4}$/);

    // Los dos eligen la misma mascota: en el original esto rompía el juego.
    b.send({ type: 'join', pet: 'oreo', code: code! });
    const [startA, startB] = await Promise.all([a.next('start'), b.next('start')]);
    expect(startA.rival.pos).toEqual(startB.you.pos);

    // A camina hasta B
    a.send({ type: 'move', ...startB.you.pos });
    expect(await b.next('rivalMove')).toMatchObject(startB.you.pos);
    await Promise.all([a.next('encounter'), b.next('encounter')]);

    a.send({ type: 'attacks', order: ['tijera', 'tijera', 'piedra', 'papel'] });
    await b.next('rivalReady');
    b.send({ type: 'attacks', order: ['tijera', 'piedra', 'papel', 'tijera'] });

    const [ra, rb] = await Promise.all([a.next('result'), b.next('result')]);
    expect(ra.result.rounds).toEqual(['tie', 'lose', 'lose', 'lose']);
    expect(rb.result.rounds).toEqual(['tie', 'win', 'win', 'win']);
    expect(ra.result.outcome).toBe('lose');
    expect(rb.rivalOrder).toEqual(['tijera', 'tijera', 'piedra', 'papel']);

    // Revancha: cuando los dos aceptan, empieza otra partida.
    a.send({ type: 'rematch' });
    await b.next('rematchRequested');
    b.send({ type: 'rematch' });
    await Promise.all([a.next('start'), b.next('start')]);

    // Si uno se va, el otro recibe aviso.
    a.close();
    await b.next('rivalLeft');
    b.close();
  });

  it('rechaza ataques que la mascota no tiene', async () => {
    const a = await client();
    const b = await client();
    a.send({ type: 'quick', pet: 'peluchin' });
    await a.next('waiting');
    b.send({ type: 'quick', pet: 'luna' });
    const [, sb] = await Promise.all([a.next('start'), b.next('start')]);
    a.send({ type: 'move', ...sb.you.pos });
    await b.next('encounter');

    b.send({ type: 'attacks', order: ['piedra', 'piedra', 'piedra', 'piedra'] }); // inválido para Luna
    a.send({ type: 'attacks', order: ['piedra', 'piedra', 'papel', 'tijera'] });
    expect(await b.next('rivalReady')).toEqual({ type: 'rivalReady' }); // B todavía no cuenta como listo
    a.close();
    b.close();
  });

  it('avisa si la sala no existe', async () => {
    const a = await client();
    a.send({ type: 'join', pet: 'sazu', code: 'ZZZZ' });
    expect((await a.next('error')).message).toMatch(/ZZZZ/);
    a.close();
  });
});
