import type { Vec } from './world';

export type Dir = 'up' | 'down' | 'left' | 'right';

const KEYS: Record<string, Dir> = {
  arrowup: 'up', w: 'up',
  arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left',
  arrowright: 'right', d: 'right',
};

/**
 * Guarda qué direcciones están presionadas (teclado y cruceta táctil).
 * Permite diagonales y no frena la mascota al soltar una tecla si otra
 * sigue presionada, como pasaba con mover('detener') en el original.
 */
export class Input {
  private keys = new Set<Dir>();
  private pad = new Set<Dir>();
  private abort = new AbortController();

  constructor() {
    const { signal } = this.abort;
    window.addEventListener('keydown', (e) => {
      const dir = KEYS[e.key.toLowerCase()];
      if (!dir) return;
      e.preventDefault();
      this.keys.add(dir);
    }, { signal });
    window.addEventListener('keyup', (e) => {
      const dir = KEYS[e.key.toLowerCase()];
      if (dir) this.keys.delete(dir);
    }, { signal });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pad.clear();
    }, { signal });
  }

  /** Conecta un botón de la cruceta: funciona con mouse, touch y lápiz. */
  bindPadButton(button: HTMLElement, dir: Dir): void {
    const { signal } = this.abort;
    const release = () => {
      this.pad.delete(dir);
      button.classList.remove('is-pressed');
    };
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.pad.add(dir);
      try {
        // Así el botón recibe el pointerup aunque el dedo se deslice fuera.
        button.setPointerCapture(e.pointerId);
      } catch {
        /* algunos navegadores lo rechazan; el pointerup normal basta */
      }
      button.classList.add('is-pressed');
    }, { signal });
    button.addEventListener('pointerup', release, { signal });
    button.addEventListener('pointercancel', release, { signal });
    button.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  }

  /** Dirección normalizada (largo 0 o 1). */
  direction(): Vec {
    const has = (d: Dir) => this.keys.has(d) || this.pad.has(d);
    const x = (has('right') ? 1 : 0) - (has('left') ? 1 : 0);
    const y = (has('down') ? 1 : 0) - (has('up') ? 1 : 0);
    const len = Math.hypot(x, y);
    return len === 0 ? { x: 0, y: 0 } : { x: x / len, y: y / len };
  }

  stop(): void {
    this.keys.clear();
    this.pad.clear();
  }

  dispose(): void {
    this.abort.abort();
  }
}
