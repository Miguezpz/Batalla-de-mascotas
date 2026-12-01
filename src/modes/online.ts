import { $, html, show } from '../ui/router';
import { pickPetScreen } from '../ui/screens/pickPet';
import { noticeScreen } from '../ui/screens/notice';
import { mapScreen } from '../ui/screens/map';
import { battleScreen, type BattleOptions } from '../ui/screens/battle';
import { getPet, type PetId } from '../data/pets';
import type { Vec } from '../game/world';
import { OnlineClient } from '../net/client';
import { CODE_LENGTH, normalizeCode, type ClientMessage, type ServerMessage } from '../../shared/protocol';

type Resolved = Awaited<ReturnType<BattleOptions['resolve']>>;

const MESSAGE = { win: '🍕¡Ganaste!🍕', lose: 'Perdiste😪', tie: 'Empate🦧' } as const;
const SEND_EVERY_MS = 66; // ~15 envíos por segundo

export function startOnline(goMenu: () => void): void {
  show(pickPetScreen({
    subtitle: 'Juega contra otra persona. Pueden elegir la misma mascota.',
    onPick: (id) => lobby(id, goMenu),
    onBack: goMenu,
  }));
}

function lobby(myId: PetId, goMenu: () => void): void {
  show((root) => {
    root.append(html(`
      <section class="screen screen--center lobby-screen">
        <h1 class="title" tabindex="-1">Multijugador</h1>
        <p class="lead">Juegas con <strong>${getPet(myId).name}</strong>.</p>
        <div class="lobby">
          <button type="button" class="card mode-card" data-quick>
            <span class="mode-emoji" aria-hidden="true">⚡</span>
            <span class="mode-title">Partida rápida</span>
            <span class="mode-text">Te emparejamos con quien esté esperando.</span>
            <span class="mode-go" aria-hidden="true"><span class="mode-go-label">Buscar</span> →</span>
          </button>
          <button type="button" class="card mode-card" data-create>
            <span class="mode-emoji" aria-hidden="true">🏠</span>
            <span class="mode-title">Crear sala</span>
            <span class="mode-text">Recibe un código y compártelo con tu rival.</span>
            <span class="mode-go" aria-hidden="true"><span class="mode-go-label">Crear</span> →</span>
          </button>
          <form class="card mode-card join-form">
            <span class="mode-emoji" aria-hidden="true">🔑</span>
            <label class="mode-title" for="code">Unirse con código</label>
            <input id="code" class="code-input" autocomplete="off" inputmode="text" maxlength="${CODE_LENGTH}" placeholder="ABCD" required>
            <button type="submit" class="btn btn-primary btn-small">Unirse</button>
          </form>
        </div>
        <div class="row"><button type="button" class="btn" data-back>← Cambiar mascota</button></div>
      </section>`));

    const input = $(root, '#code') as HTMLInputElement;
    input.addEventListener('input', () => (input.value = normalizeCode(input.value)));
    $(root, '[data-quick]').addEventListener('click', () => connect(myId, { type: 'quick', pet: myId }, goMenu));
    $(root, '[data-create]').addEventListener('click', () => connect(myId, { type: 'create', pet: myId }, goMenu));
    $(root, '.join-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = normalizeCode(input.value);
      if (code.length === CODE_LENGTH) connect(myId, { type: 'join', pet: myId, code }, goMenu);
    });
    $(root, '[data-back]').addEventListener('click', () => startOnline(goMenu));
  });
}

function connect(myId: PetId, first: ClientMessage, goMenu: () => void): void {
  let rivalPet: PetId = myId;
  const player = { pet: myId, pos: { x: 0, y: 0 } as Vec, label: 'Tú' };
  const rival = { pos: { x: 0, y: 0 } as Vec, target: { x: 0, y: 0 } as Vec };
  let pendingResult: ((r: Resolved) => void) | null = null;
  let setNotice: ((text: string) => void) | null = null;

  const leave = () => {
    client.send({ type: 'leave' });
    client.close();
    goMenu();
  };
  const backToLobby = () => {
    client.close();
    lobby(myId, goMenu);
  };

  let connected = false;
  const client = new OnlineClient(onMessage, () =>
    show(noticeScreen(connected
      ? {
          title: 'Se perdió la conexión',
          text: 'La partida se cortó. Puedes volver a buscar rival.',
          actions: [{ label: 'Volver al menú', primary: true, run: goMenu }],
        }
      : {
          title: 'El multijugador no está disponible',
          text: 'El servidor del juego no respondió. Mientras tanto puedes jugar la Campaña o un combate Aleatorio.',
          actions: [
            { label: 'Volver al menú', primary: true, run: goMenu },
            { label: 'Reintentar', run: backToLobby },
          ],
        })),
  );

  show(noticeScreen({ title: 'Conectando…', text: 'Si el servidor estaba dormido, puede tardar hasta un minuto.', spinner: true, actions: [{ label: 'Cancelar', run: backToLobby }] }));
  client.ready().then(() => {
    connected = true;
    client.send(first);
  }).catch(() => {
    /* el aviso de desconexión ya se muestra */
  });

  function goMap(): void {
    let lastSent = 0;
    let sent: Vec = { ...player.pos };
    show(mapScreen({
      heading: '¡Encuentra a tu rival!',
      hud: () => `Tú: ${getPet(myId).name} · Rival: ${getPet(rivalPet).name}`,
      player,
      others: () => [{ pet: rivalPet, pos: rival.pos, label: 'Rival' }],
      update: (dt) => {
        // Interpolación suave hacia la última posición recibida del rival.
        const k = Math.min(1, dt * 12);
        rival.pos = { x: rival.pos.x + (rival.target.x - rival.pos.x) * k, y: rival.pos.y + (rival.target.y - rival.pos.y) * k };

        const now = performance.now();
        const changed = sent.x !== player.pos.x || sent.y !== player.pos.y;
        if (changed && now - lastSent >= SEND_EVERY_MS) {
          lastSent = now;
          sent = { ...player.pos };
          client.send({ type: 'move', x: sent.x, y: sent.y });
        }
      },
      onLeave: leave,
    }));
  }

  function goBattle(): void {
    show(battleScreen({
      me: { pet: getPet(myId), label: 'Tú' },
      rival: { pet: getPet(rivalPet), label: 'Rival' },
      waitingText: 'Esperando a que tu rival elija sus ataques…',
      resolve: (order) => {
        client.send({ type: 'attacks', order });
        return new Promise((res) => (pendingResult = res));
      },
      bindNotice: (fn) => (setNotice = fn),
      finish: (result) => ({
        message: MESSAGE[result.outcome],
        actions: [
          {
            label: 'Revancha',
            primary: true,
            run: () => {
              client.send({ type: 'rematch' });
              show(noticeScreen({ title: 'Revancha', text: 'Esperando a que tu rival acepte…', spinner: true, actions: [{ label: 'Salir', run: leave }] }));
            },
          },
          { label: 'Menú', run: leave },
        ],
      }),
    }));
  }

  function onMessage(msg: ServerMessage): void {
    switch (msg.type) {
      case 'waiting':
        show(noticeScreen({
          title: msg.code ? 'Sala creada' : 'Buscando rival…',
          text: msg.code ? 'Comparte este código con tu rival:' : 'En cuanto alguien más elija “Partida rápida”, empieza el juego.',
          spinner: !msg.code,
          extra: msg.code ? `<p class="room-code" aria-label="Código ${[...msg.code].join(' ')}">${msg.code}</p><p class="hint">Esperando a que se una…</p>` : '',
          actions: [{ label: 'Cancelar', run: backToLobby }],
        }));
        break;
      case 'error':
        client.close();
        show(noticeScreen({ title: 'Ups', text: msg.message, actions: [{ label: 'Volver', primary: true, run: () => lobby(myId, goMenu) }] }));
        break;
      case 'start':
        rivalPet = msg.rival.pet;
        player.pos = msg.you.pos;
        rival.pos = { ...msg.rival.pos };
        rival.target = { ...msg.rival.pos };
        pendingResult = null;
        setNotice = null;
        goMap();
        break;
      case 'rivalMove':
        rival.target = { x: msg.x, y: msg.y };
        break;
      case 'encounter':
        goBattle();
        break;
      case 'rivalReady':
        setNotice?.('Tu rival ya eligió sus ataques ⏳');
        break;
      case 'result':
        pendingResult?.({ rivalOrder: msg.rivalOrder, result: msg.result });
        pendingResult = null;
        break;
      case 'rematchRequested':
        setNotice?.('Tu rival quiere la revancha 🔁');
        break;
      case 'rivalLeft':
        client.close();
        show(noticeScreen({ title: 'Tu rival se fue', text: 'La partida terminó.', actions: [{ label: 'Volver al menú', primary: true, run: goMenu }] }));
        break;
    }
  }
}
