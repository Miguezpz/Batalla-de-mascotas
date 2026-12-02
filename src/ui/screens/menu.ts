import { html, type Screen } from '../router';
import { asset, preloadGameImages } from '../assets';
import { PETS } from '../../data/pets';
import { eraCallout } from '../toggle';

export type Mode = 'campaign' | 'random' | 'online';

const MODES: { id: Mode; title: string; text: string; emoji: string }[] = [
  { id: 'campaign', title: 'Campaña', text: 'Recorre el mapa y derrota a las 5 mascotas rivales, una por una.', emoji: '🗺️' },
  { id: 'random', title: 'Aleatorio', text: 'Un combate rápido contra una mascota al azar.', emoji: '🎲' },
  { id: 'online', title: 'Multijugador', text: 'Juega contra otra persona en tiempo real con un código de sala.', emoji: '🌐' },
];

export function menuScreen(onMode: (mode: Mode) => void): Screen {
  return (root) => {
    root.append(html(`
      <section class="screen screen--center menu">
        <header class="hero">
          <div class="hero-heads" aria-hidden="true">
            ${PETS.map((p) => `<img src="${asset.head(p.id)}" width="64" height="64" alt="">`).join('')}
          </div>
          <h1 class="title" tabindex="-1">Batalla de mascotas</h1>
          <p class="lead">Piedra, papel o tijera con las mascotas de mi familia.</p>
        </header>
        <div class="mode-grid">
          ${MODES.map((m) => `
            <button type="button" class="card mode-card" data-mode="${m.id}">
              <span class="mode-emoji" aria-hidden="true">${m.emoji}</span>
              <span class="mode-title">${m.title}</span>
              <span class="mode-text">${m.text}</span>
              <span class="mode-go" aria-hidden="true"><span class="mode-go-label">Jugar</span> →</span>
            </button>`).join('')}
        </div>
        ${eraCallout()}
      </section>`));

    preloadGameImages(PETS.map((p) => p.id));

    root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) =>
      b.addEventListener('click', () => onMode(b.dataset.mode as Mode)),
    );
  };
}
