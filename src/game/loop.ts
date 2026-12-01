/**
 * Bucle con requestAnimationFrame. `dt` está en segundos, así la velocidad
 * es la misma en cualquier pantalla (el original movía la mascota un número
 * fijo de píxeles cada 10 ms con setInterval).
 */
export function startLoop(tick: (dt: number) => void): () => void {
  let running = true;
  let last = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    tick(dt);
    // `tick` puede detener el bucle (por ejemplo, al empezar un combate).
    if (running) frame = requestAnimationFrame(step);
  });
  return () => {
    running = false;
    cancelAnimationFrame(frame);
  };
}
