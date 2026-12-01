import express from 'express';
import { createServer, type Server } from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { getPet, type PetId } from '../src/data/pets';
import type { Attack } from '../src/data/attacks';
import { invertResult, isValidOrder, resolveBattle } from '../src/game/combat';
import { touches } from '../src/game/collision';
import { placePets } from '../src/game/placement';
import { clampToWorld, type Vec } from '../src/game/world';
import { CODE_ALPHABET, CODE_LENGTH, parseClientMessage, type ServerMessage } from '../shared/protocol';

interface Player {
  ws: WebSocket;
  pet: PetId;
  pos: Vec;
  order: Attack[] | null;
  wantsRematch: boolean;
  room: Room | null;
}

interface Room {
  code: string | null; // null = partida rápida
  players: Player[];
  phase: 'waiting' | 'map' | 'battle' | 'result';
}

/**
 * Lógica de salas. El servidor es la autoridad: decide dónde aparecen las
 * mascotas, detecta el encuentro y resuelve el combate, así nadie puede
 * hacer trampa y los dos ven exactamente el mismo resultado.
 */
export function createGameServer(): { server: Server; wss: WebSocketServer } {
  const app = express();
  const dist = fileURLToPath(new URL('../dist', import.meta.url));
  app.use(express.static(dist));

  const server = createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const rooms = new Set<Room>();
  const send = (p: Player, msg: ServerMessage) => {
    if (p.ws.readyState === WebSocket.OPEN) p.ws.send(JSON.stringify(msg));
  };
  const rival = (p: Player) => p.room?.players.find((o) => o !== p);

  const newCode = () => {
    const taken = new Set([...rooms].map((r) => r.code));
    for (;;) {
      const code = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join('');
      if (!taken.has(code)) return code;
    }
  };

  const startMatch = (room: Room) => {
    const [a, b] = room.players as [Player, Player];
    const [posA, posB] = placePets(2) as [Vec, Vec];
    a.pos = posA;
    b.pos = posB;
    for (const p of room.players) {
      p.order = null;
      p.wantsRematch = false;
    }
    room.phase = 'map';
    send(a, { type: 'start', you: { pet: a.pet, pos: a.pos }, rival: { pet: b.pet, pos: b.pos } });
    send(b, { type: 'start', you: { pet: b.pet, pos: b.pos }, rival: { pet: a.pet, pos: a.pos } });
  };

  const joinRoom = (p: Player, room: Room) => {
    room.players.push(p);
    p.room = room;
    if (room.players.length === 2) startMatch(room);
    else send(p, { type: 'waiting', code: room.code });
  };

  const leaveRoom = (p: Player) => {
    const room = p.room;
    if (!room) return;
    p.room = null;
    rooms.delete(room);
    for (const other of room.players) {
      if (other === p) continue;
      other.room = null;
      send(other, { type: 'rivalLeft' });
    }
  };

  wss.on('connection', (ws) => {
    const p: Player = { ws, pet: 'peluchin', pos: { x: 0, y: 0 }, order: null, wantsRematch: false, room: null };

    ws.on('message', (data) => {
      const msg = parseClientMessage(String(data));
      if (!msg) return;
      const room = p.room;

      switch (msg.type) {
        case 'quick': {
          if (room) return;
          p.pet = msg.pet;
          const open = [...rooms].find((r) => r.code === null && r.phase === 'waiting' && r.players.length === 1);
          if (open) joinRoom(p, open);
          else {
            const r: Room = { code: null, players: [], phase: 'waiting' };
            rooms.add(r);
            joinRoom(p, r);
          }
          return;
        }
        case 'create': {
          if (room) return;
          p.pet = msg.pet;
          const r: Room = { code: newCode(), players: [], phase: 'waiting' };
          rooms.add(r);
          joinRoom(p, r);
          return;
        }
        case 'join': {
          if (room) return;
          p.pet = msg.pet;
          const r = [...rooms].find((x) => x.code === msg.code);
          if (!r) return send(p, { type: 'error', message: `No existe la sala ${msg.code}.` });
          if (r.players.length >= 2) return send(p, { type: 'error', message: 'Esa sala ya está llena.' });
          joinRoom(p, r);
          return;
        }
        case 'move': {
          if (room?.phase !== 'map') return;
          p.pos = clampToWorld({ x: msg.x, y: msg.y });
          const other = rival(p);
          if (!other) return;
          send(other, { type: 'rivalMove', x: p.pos.x, y: p.pos.y });
          if (touches(p.pos, other.pos)) {
            room.phase = 'battle';
            room.players.forEach((x) => send(x, { type: 'encounter' }));
          }
          return;
        }
        case 'attacks': {
          if (room?.phase !== 'battle' || p.order || !isValidOrder(msg.order, getPet(p.pet))) return;
          p.order = msg.order;
          const other = rival(p);
          if (!other) return;
          if (!other.order) return send(other, { type: 'rivalReady' });
          room.phase = 'result';
          const result = resolveBattle(p.order, other.order);
          send(p, { type: 'result', rivalOrder: other.order, result });
          send(other, { type: 'result', rivalOrder: p.order, result: invertResult(result) });
          return;
        }
        case 'rematch': {
          if (room?.phase !== 'result') return;
          p.wantsRematch = true;
          const other = rival(p);
          if (other?.wantsRematch) startMatch(room);
          else if (other) send(other, { type: 'rematchRequested' });
          return;
        }
        case 'leave':
          leaveRoom(p);
          return;
      }
    });

    ws.on('close', () => leaveRoom(p));
  });

  return { server, wss };
}

// Arranca solo cuando se ejecuta directamente (no en las pruebas).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 8080;
  createGameServer().server.listen(port, () => {
    console.log(`Servidor del juego en http://localhost:${port}`);
  });
}
