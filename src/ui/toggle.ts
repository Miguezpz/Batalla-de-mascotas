/**
 * Tarjeta del menú que invita a ver la versión original (Antes).
 * Toda la tarjeta es clickeable: el enlace "Antes" se estira sobre ella.
 */
export function eraCallout(): string {
  return `
    <nav class="era-callout" aria-label="Versión del juego">
      <span class="era-callout-icon" aria-hidden="true">✏️</span>
      <p class="era-callout-text">
        <strong>¿Cómo empezó?</strong>
        <span>Explora la versión original, hecha a mano y sin IA.</span>
      </p>
      <span class="era-toggle">
        <a href="/antes/index.html" aria-label="Antes: ver la versión original">Antes</a>
        <span aria-current="page">Ahora</span>
      </span>
    </nav>`;
}
