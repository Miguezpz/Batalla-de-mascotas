# Plan: rediseño de layouts de "Ahora" (desktop y mobile)

Alcance: solo la versión nueva (`/`, `src/`). La versión **Antes** (`public/antes/`) no se toca.
Se mantiene la identidad visual actual (amarillo `#FFD95A`, morado, bordes negros gruesos, sombras duras, Nunito).
Lo que cambia es **cómo se acomoda cada pantalla** según el tamaño.

---

## 1. Diagnóstico (medido en el navegador)

Viewports de referencia: desktop **1280×800**, celular **375×812**.

| Pantalla | Desktop 1280×800 | Celular 375×812 |
|---|---|---|
| Menú | Columna de 760 px con mucho espacio vacío a los lados; tarjetas pequeñas. | El botón fijo **Antes \| Ahora** se encima sobre las cabezas del hero. Alto 825 px: no cabe por poco. |
| Elegir mascota | Alto 892 px: el botón **Seleccionar** queda bajo el pliegue (fotos de ~220 px). | Alto 1001 px: hay que bajar para encontrar **Seleccionar**. |
| Mapa | Alto 938 px: la cruceta (inútil con mouse/teclado) empuja **Salir** fuera de la pantalla. El título ocupa mucho alto. | El mapa mide solo ~340×250 px; la cruceta (3×62 px) ocupa casi lo mismo. Se muestra "Teclado: flechas o WASD" en un teléfono. El título se parte en 2 líneas. |
| Combate | Alto 892 px: **¡Pelear!** cortado. Al revelar crece a 1265 px: los luchadores y el marcador se salen de la vista y el resultado obliga a bajar. | Las tarjetas de luchadores usan ~40 % de la pantalla. Durante el duelo queda un hueco vacío (`.notice-line`) y la lista de rondas cae bajo el pliegue. |
| Lobby / avisos | Bien en general. | Las 3 tarjetas apiladas son altas; mismo problema del botón Antes \| Ahora. |

Causas de fondo:
- Un solo contenedor global `#app { max-width: 760px }` para todas las pantallas.
- Un solo breakpoint (`max-width: 560px`) y nada para alturas bajas ni para celular horizontal.
- El botón **Antes | Ahora** es `position: fixed` encima del contenido.
- Las acciones principales viven al final del flujo en vez de en un lugar fijo y predecible.

---

## 2. Principios del nuevo layout

1. **Cada pantalla cabe en un viewport** (sin scroll) en 1280×800 y en 375×667; la acción principal siempre visible.
2. **Mobile-first**: los estilos base son del celular; desktop se agrega con `min-width`.
3. **Zona del pulgar**: en celular las acciones principales van en una barra inferior fija.
4. **Desktop aprovecha el ancho**: layouts a 2–3 columnas en vez de una columna estirada.
5. Objetivos táctiles ≥ 44 px, sin scroll horizontal, `safe-area-inset` en iPhone.

### Breakpoints

| Nombre | Regla | Uso |
|---|---|---|
| base | — | Celular vertical (≥ 320 px) |
| `md` | `min-width: 640px` | Tablet vertical / celular grande horizontal |
| `lg` | `min-width: 1024px` | Desktop: layouts de varias columnas |
| `short` | `max-height: 560px` and `orientation: landscape` | Celular horizontal: layout "consola" |
| `fine` | `hover: hover` and `pointer: fine` | Mouse: ocultar cruceta, mostrar atajos de teclado |
| `coarse` | `pointer: coarse` | Táctil: ocultar pistas de teclado |

### Tokens nuevos (en `:root`)

- Espaciado: `--space-1..6` (4, 8, 12, 16, 24, 32).
- Tipografía fluida: `--fs-title`, `--fs-lead`, `--fs-body` con `clamp()`.
- Alturas: `--header-h` (52 px mobile / 60 px desktop), `--actionbar-h` (72 px + `env(safe-area-inset-bottom)`).
- Anchos por pantalla: `--w-narrow: 480px`, `--w-content: 960px`, `--w-wide: 1180px`.

---

## 3. Estructura común (app shell)

```
┌───────────────────────────────────────────┐
│ header: logo/cabeza + título corto │ Antes|Ahora │  ← en flujo, ya no fixed
├───────────────────────────────────────────┤
│                                           │
│   .screen  (grid; ocupa 100dvh - header)  │
│                                           │
├───────────────────────────────────────────┤
│ .action-bar (solo mobile, sticky bottom)  │  ← Seleccionar / ¡Pelear! / Salir
└───────────────────────────────────────────┘
```

Cambios:
- `index.html`: `<header class="app-header">` con el toggle dentro; el `<h1>` de cada pantalla sigue en `.screen` (se conserva el foco accesible del router).
- `#app` pierde el `max-width` global; cada `.screen` declara su ancho (`.screen--narrow`, `--content`, `--wide`).
- Nuevo componente `.action-bar`: en base es `position: sticky; bottom: 0` con fondo y borde superior; en `lg` vuelve a ser una fila normal dentro de la pantalla. Se agrega un helper en `router.ts` (p. ej. `renderActions` ya existe; se reutiliza para llenarla).

---

## 4. Diseño por pantalla

### 4.1 Menú (`ui/screens/menu.ts`)

**Mobile**
```
┌ header ──────────────┐
│  (cabezas 40px)      │
│  Batalla de mascotas │
│  Piedra, papel…      │
│ ┌──────────────────┐ │
│ │🗺️ Campaña      › │ │  ← tarjetas en fila: emoji | título+texto | flecha
│ ├──────────────────┤ │
│ │🎲 Aleatorio    › │ │
│ ├──────────────────┤ │
│ │🌐 Multijugador › │ │
│ └──────────────────┘ │
└──────────────────────┘
```
- Variante `.mode-card--row` (horizontal, más baja). Las 3 caben sin scroll.

**Desktop (`lg`)**
```
┌──────────── 960px ────────────┐
│   cabezas (64px, animadas)    │
│   BATALLA DE MASCOTAS (grande)│
│   lead                        │
│ ┌────────┐┌────────┐┌────────┐│
│ │ 🗺️     ││ 🎲     ││ 🌐     ││  ← tarjetas altas, emoji grande,
│ │Campaña ││Aleatorio││Multi  ││    botón "Jugar" visible al pie
│ └────────┘└────────┘└────────┘│
└───────────────────────────────┘
```
- Hero y tarjetas centrados verticalmente en el viewport.

### 4.2 Elegir mascota (`ui/screens/pickPet.ts`)

**Mobile**
- Grid 2×3 con tarjetas compactas (foto `aspect-ratio: 4/3`, nombre, ataques).
- `.action-bar` fija: `← Menú` | `Seleccionar Peluchin` (el nombre aparece al elegir).

**Desktop (`lg`)**: dos columnas
```
┌──────────────── 1180px ─────────────────┐
│ Elige tu mascota                        │
│ ┌────┐┌────┐┌────┐ │ ┌───────────────┐  │
│ │    ││    ││    │ │ │  foto grande  │  │
│ └────┘└────┘└────┘ │ │  Peluchin     │  │
│ ┌────┐┌────┐┌────┐ │ │  ataques x4   │  │
│ │    ││    ││    │ │ │ [Seleccionar] │  │
│ └────┘└────┘└────┘ │ └───────────────┘  │
└─────────────────────────────────────────┘
```
- Panel de detalle a la derecha (vacío con un texto guía hasta elegir). Fotos del grid ~150 px: todo cabe en 800 px.
- Marcado: agregar `<aside class="pet-detail">`; se llena en el `change` del form que ya existe.

### 4.3 Mapa (`ui/screens/map.ts`)

**Mobile vertical**
- El título pasa a una línea pequeña junto al HUD (`.map-bar`: título corto + "Rivales: 5" + botón Salir ✕).
- Mapa a todo el ancho (sin marco grueso, margen 8 px).
- Cruceta abajo, centrada en la zona del pulgar, botones de 56 px.
- Ocultar "Teclado: flechas o WASD" con `@media (pointer: coarse)`.

**Celular horizontal (`short`)** — layout consola
```
┌────────────────────────────────────┐
│ ▲      ┌──────────────────┐  [✕]  │
│◀ ▶     │       mapa       │  HUD   │
│ ▼      └──────────────────┘        │
└────────────────────────────────────┘
```
- Grid de 3 columnas; el mapa toma el alto disponible (`height: calc(100dvh - …)`, ancho por `aspect-ratio`).

**Desktop (`lg`)**
```
┌──────────────────── 1180px ────────────────────┐
│ ¡Recorre el mapa!   Rivales: 5     [Salir]     │  ← barra superior
│ ┌────────────────────────────────────────────┐ │
│ │                 mapa grande                │ │  ← alto = viewport - barra
│ └────────────────────────────────────────────┘ │
│        Flechas o WASD para moverte             │
└────────────────────────────────────────────────┘
```
- Cruceta oculta con `fine` (se mantiene si el dispositivo es táctil aunque sea ancho).
- Tamaño del mapa: `width: min(100%, (100dvh - var(--header-h) - 120px) * 600 / 445)`. `MapRenderer` ya usa `ResizeObserver` y `clientWidth`, así que no requiere cambios de lógica.

### 4.4 Combate (`ui/screens/battle.ts`) — la pantalla con más cambios

**Mobile**
```
┌ marcador compacto ───────────┐
│ (o) Peluchin 🏆2 VS 💀1 Luna (o)│  ← avatares 48px en una fila, sticky arriba
├──────────────────────────────┤
│ Fase 1: picker               │
│   slots ① ② ③ ④              │
│   [Piedra][Piedra]           │
│   [Papel ][Tijera]           │
│ Fase 2: duelo (mismo lugar)  │
│   manos + "¡o tijera!"       │
│   rondas como chips ● ● ○ ○  │
│ Fase 3: resultado            │
├──────────────────────────────┤
│ action-bar: Deshacer|¡Pelear!│  → luego: Otro rival | Menú
└──────────────────────────────┘
```
- Las tarjetas grandes de luchadores se reemplazan por un **marcador** (`.scoreboard`) pequeño y fijo.
- Picker, duelo y resultado se **turnan en el mismo espacio** (en vez de apilarse hacia abajo), así nunca hace falta bajar.
- Las rondas pasan de lista vertical a una tira horizontal de 4 chips (ícono mío / resultado / ícono rival), visible bajo el duelo.
- `.notice-line` solo ocupa espacio cuando tiene texto.

**Desktop (`lg`)**: tres columnas
```
┌────────────────────── 1180px ──────────────────────┐
│ ┌──────────┐ ┌──────────────────────┐ ┌──────────┐ │
│ │ foto     │ │ picker / duelo /     │ │ foto     │ │
│ │ Peluchin │ │ resultado            │ │ Luna     │ │
│ │ 🏆 2     │ │                      │ │ 💀 1     │ │
│ └──────────┘ │ rondas: ● ● ○ ○      │ └──────────┘ │
│              └──────────────────────┘              │
└────────────────────────────────────────────────────┘
```
- Los luchadores quedan siempre visibles a los lados; el centro cambia de fase. Cabe en 800 px de alto.
- Marcado: mover `.versus` a `grid-template-areas: "me stage rival"`; en mobile las mismas figuras se renderizan compactas (misma fuente, distinta presentación por CSS) para no duplicar HTML.

### 4.5 Lobby multijugador y avisos (`modes/online.ts`, `ui/screens/notice.ts`)

- Lobby: reutiliza `.mode-card--row` en mobile (como el menú) y 3 columnas en desktop. "Unirse con código" mantiene input + botón en la misma fila en `md+`.
- Avisos: tarjeta centrada vertical y horizontalmente (`min-height` del área disponible); acciones en `.action-bar` en mobile.

---

## 5. Fases de implementación

Cada fase es un commit pequeño y verificable en el navegador.

| Fase | Contenido | Archivos |
|---|---|---|
| 0. Base | Tokens, breakpoints, app shell con header en flujo, anchos por pantalla, `.action-bar`. Arregla el encime del toggle. | `index.html`, `src/styles.css`, `src/ui/toggle.ts`, `src/ui/router.ts` |
| 1. Menú + lobby | `.mode-card--row` en mobile, tarjetas grandes en desktop, centrado vertical. | `menu.ts`, `online.ts`, `styles.css` |
| 2. Elegir mascota | Grid compacto + action-bar (mobile); grid + panel de detalle (desktop). | `pickPet.ts`, `styles.css` |
| 3. Mapa | Barra superior compacta, mapa por alto, cruceta según puntero, layout consola horizontal. | `map.ts`, `styles.css` |
| 4. Combate | Marcador compacto, fases en el mismo espacio, rondas en chips, 3 columnas en desktop. | `battle.ts`, `styles.css` |
| 5. QA | Revisión en todos los viewports, accesibilidad y movimiento reducido. | — |

Recomendación: si `styles.css` crece mucho (hoy 253 líneas), separarlo en `base.css` + un archivo por pantalla en `src/styles/`.

---

## 6. Criterios de aceptación

Verificar en: **375×667**, **390×844**, **844×390** (horizontal), **768×1024**, **1280×800**, **1440×900**.

- [x] Ninguna pantalla necesita scroll para llegar a su acción principal.
- [x] El botón Antes | Ahora no tapa nada en ningún tamaño.
- [x] Sin scroll horizontal; objetivos táctiles ≥ 44 px.
- [x] Mapa: cruceta visible solo en táctil; en desktop el mapa ocupa al menos el 70 % del alto.
- [x] Combate: marcador visible durante todo el duelo; resultado y botones sin bajar.
- [x] Teclado: el foco sigue llegando al `h1` de cada pantalla y al primer botón del resultado.
- [x] `prefers-reduced-motion` sigue desactivando animaciones.
- [x] `npm test` y `npm run typecheck` pasan (los cambios son de UI; la lógica de `src/game/` no se toca).

### Resultado del QA (Fase 5)

Revisado con un script que recorre menú → elegir mascota → combate (elección, duelo, resultado) → mapa en los 6 tamaños.

- En 375×667 y 390×844 nada queda fuera; en Elegir mascota la página es más alta, pero la barra fija mantiene visible **Elegir**.
- 844×390: el menú usa 3 columnas compactas y el combate y el mapa ocultan el encabezado. El duelo cabe con el marcador fijo arriba.
- 1280×800 y 1440×900: todas las pantallas caben sin scroll; el mapa ocupa el 70–73 % del alto.
- Objetivos táctiles: con `pointer: coarse`, el toggle, **Salir** y **Saltar animación** llegan a 44 px.
- El emulador solo simula táctil por debajo de 768 px, así que en 768×1024 se probó con mouse.
