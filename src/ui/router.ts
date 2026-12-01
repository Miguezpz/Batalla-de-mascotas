export type Cleanup = () => void;
export type Screen = (root: HTMLElement) => Cleanup | void;

const root = document.querySelector<HTMLElement>('#app')!;
let cleanup: Cleanup | undefined;

/** Cambia de pantalla: limpia la anterior (listeners, bucles) y dibuja la nueva. */
export function show(screen: Screen): void {
  cleanup?.();
  cleanup = undefined;
  root.replaceChildren();
  window.scrollTo({ top: 0 });
  cleanup = screen(root) ?? undefined;
  // Accesibilidad: lleva el foco al título de la pantalla nueva.
  root.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
}

/** Crea elementos a partir de HTML confiable (solo textos del propio juego). */
export function html(markup: string): DocumentFragment {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content;
}

export function $(root: ParentNode, selector: string): HTMLElement {
  const el = root.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`No existe ${selector}`);
  return el;
}

export interface Action {
  label: string;
  primary?: boolean;
  run: () => void;
}

export function renderActions(container: HTMLElement, actions: readonly Action[]): void {
  container.replaceChildren(
    ...actions.map((a) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = a.primary ? 'btn btn-primary' : 'btn';
      b.textContent = a.label;
      b.addEventListener('click', a.run, { once: true });
      return b;
    }),
  );
}
