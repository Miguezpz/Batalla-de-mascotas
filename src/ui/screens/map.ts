import { $, html, type Screen } from '../router';
import { asset, image } from '../assets';
import { Input, type Dir } from '../../game/input';
import { startLoop } from '../../game/loop';
import { MapRenderer, type Sprite } from '../../game/render';
import { clampToWorld, SPEED, type Vec } from '../../game/world';
import type { PetId } from '../../data/pets';

export interface MapActor {
  pet: PetId;
  pos: Vec;
  label?: string;
}

export interface MapScene {
  heading: string;
  hud: () => string;
  player: MapActor;
  others: () => readonly MapActor[];
  /** Se llama cada cuadro después de mover al jugador. */
  update: (dt: number, moved: boolean) => void;
  onLeave: () => void;
}

const PAD: { dir: Dir; label: string; symbol: string }[] = [
  { dir: 'up', label: 'Arriba', symbol: '▲' },
  { dir: 'left', label: 'Izquierda', symbol: '◀' },
  { dir: 'right', label: 'Derecha', symbol: '▶' },
  { dir: 'down', label: 'Abajo', symbol: '▼' },
];

export function mapScreen(scene: MapScene): Screen {
  return (root) => {
    root.append(html(`
      <section class="screen screen--wide map-screen">
        <div class="map-bar">
          <h1 class="map-title" tabindex="-1">${scene.heading}</h1>
          <p class="hud" role="status"></p>
          <button type="button" class="btn btn-small map-leave" data-leave>Salir</button>
        </div>
        <div class="map-frame">
          <canvas class="map" aria-label="Mapa. Muévete con las flechas, WASD o la cruceta."></canvas>
        </div>
        <div class="dpad">
          ${PAD.map((p) => `<button type="button" class="dpad-btn dpad-${p.dir}" data-dir="${p.dir}" aria-label="${p.label}">${p.symbol}</button>`).join('')}
        </div>
        <p class="hint map-hint">Muévete con las flechas o WASD</p>
      </section>`));

    const hud = $(root, '.hud');
    const renderer = new MapRenderer($(root, 'canvas') as HTMLCanvasElement, image(asset.map));
    const input = new Input();
    root.querySelectorAll<HTMLElement>('[data-dir]').forEach((b) => input.bindPadButton(b, b.dataset.dir as Dir));
    $(root, '[data-leave]').addEventListener('click', scene.onLeave);

    let lastHud = '';
    const stop = startLoop((dt) => {
      const dir = input.direction();
      const moved = dir.x !== 0 || dir.y !== 0;
      if (moved) {
        scene.player.pos = clampToWorld({
          x: scene.player.pos.x + dir.x * SPEED * dt,
          y: scene.player.pos.y + dir.y * SPEED * dt,
        });
      }

      const sprites: Sprite[] = scene.others().map((o) => ({
        img: image(asset.enemyHead(o.pet)),
        pos: o.pos,
        label: o.label,
        ring: '#e0245e',
      }));
      // Igual que en el original: la mascota del jugador se dibuja encima.
      sprites.push({ img: image(asset.head(scene.player.pet)), pos: scene.player.pos, label: scene.player.label, ring: '#c95bc9' });
      renderer.draw(sprites);

      const text = scene.hud();
      if (text !== lastHud) hud.textContent = lastHud = text;

      scene.update(dt, moved);
    });

    return () => {
      stop();
      input.dispose();
      renderer.dispose();
    };
  };
}
