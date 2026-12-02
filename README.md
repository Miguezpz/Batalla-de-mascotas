# Batalla-de-mascotas

It is a web game about my family pets with pokemon style's inspiration.

The game is a rock, paper, scissors type of.

## Antes y Ahora

La página tiene un botón **Antes | Ahora** arriba a la derecha:

- **Antes** (`/antes/index.html`): mi versión original, escrita a mano sin IA, en HTML, CSS y JavaScript. Está en [`public/antes/`](public/antes/) y solo se cambiaron las rutas de las imágenes y se agregó el botón.
- **Ahora** (`/`): la versión reescrita con IA en **TypeScript** (Vite, sin framework). Tiene:
  - modos Campaña, Aleatorio y **Multijugador en tiempo real** (WebSockets, salas con código o partida rápida);
  - un mundo lógico fijo de 600×445 escalado al tamaño de la pantalla, con canvas nítido;
  - movimiento con `requestAnimationFrame`, diagonales, teclado (flechas/WASD) y cruceta táctil;
  - combate revelado ronda por ronda;
  - el servidor como autoridad: decide las posiciones, detecta el encuentro y resuelve el combate;
  - pruebas con Vitest.

## Cómo correrlo

```bash
npm install
npm run dev        # juego en http://localhost:5173 (+ servidor WebSocket en :8080)
```

Otros comandos:

```bash
npm test           # pruebas (Vitest)
npm run typecheck  # revisión de tipos
npm run build      # genera dist/
npm start          # sirve dist/ y el WebSocket en http://localhost:8080
npm run images     # regenera las imágenes optimizadas de public/img (WebP)
```

## Estructura

```
public/antes/      versión original (Antes)
public/img/        imágenes optimizadas de Ahora (generadas con npm run images)
scripts/           script de optimización de imágenes
src/data/          mascotas y ataques
src/game/          lógica pura: combate, choques, colocación, mundo, bucle, entrada, dibujo
src/ui/            pantallas y botón Antes | Ahora
src/modes/         campaña, aleatorio y multijugador
src/net/           cliente WebSocket
shared/            protocolo de mensajes cliente ↔ servidor
server/            servidor Express + ws
tests/             pruebas
```

El multijugador necesita un servidor Node siempre encendido (por ejemplo Render, Fly o Railway); no funciona en un hosting solo estático.
