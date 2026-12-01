import type { ClientMessage, ServerMessage } from '../../shared/protocol';

/** Conexión WebSocket con mensajes tipados. */
export class OnlineClient {
  private ws: WebSocket;
  private closedByUs = false;

  constructor(onMessage: (msg: ServerMessage) => void, onDisconnect: () => void) {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    // En hosting estático (Netlify) se puede apuntar a un servidor aparte con VITE_WS_URL.
    const url = import.meta.env.VITE_WS_URL ?? `${proto}://${location.host}/ws`;
    this.ws = new WebSocket(url);
    this.ws.addEventListener('message', (e) => onMessage(JSON.parse(String(e.data)) as ServerMessage));
    this.ws.addEventListener('close', () => {
      if (!this.closedByUs) onDisconnect();
    });
  }

  ready(): Promise<void> {
    if (this.ws.readyState === WebSocket.OPEN) return Promise.resolve();
    return new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve(), { once: true });
      this.ws.addEventListener('error', () => reject(new Error('No se pudo conectar')), { once: true });
    });
  }

  send(msg: ClientMessage): void {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  close(): void {
    this.closedByUs = true;
    this.ws.close();
  }
}
