/** Botón del encabezado para cambiar entre la versión original (Antes) y esta (Ahora). */
export function mountEraToggle(container: HTMLElement): void {
  container.innerHTML = `
    <nav class="era-toggle" aria-label="Versión del juego">
      <a href="/antes/index.html" title="Mi versión original, escrita a mano sin IA">Antes</a>
      <span aria-current="page" title="Versión nueva en TypeScript, hecha con IA">Ahora</span>
    </nav>`;
}
