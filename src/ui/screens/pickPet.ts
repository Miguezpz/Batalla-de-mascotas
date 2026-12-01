import { $, html, type Screen } from '../router';
import { asset, ATTACK_LABEL } from '../assets';
import { PETS, type PetId } from '../../data/pets';

export function pickPetScreen(opts: { subtitle: string; onPick: (id: PetId) => void; onBack: () => void }): Screen {
  return (root) => {
    root.append(html(`
      <section class="screen">
        <h1 class="title" tabindex="-1">Elige tu mascota</h1>
        <p class="lead">${opts.subtitle}</p>
        <form class="pet-form">
          <fieldset class="pet-grid">
            <legend class="sr-only">Mascotas</legend>
            ${PETS.map((p) => `
              <label class="card pet-card">
                <input type="radio" name="pet" value="${p.id}" class="sr-only">
                <img src="${asset.photo(p.id)}" alt="" loading="lazy">
                <span class="pet-name">${p.name}</span>
                <span class="pet-attacks" aria-label="Ataques: ${p.attacks.map((a) => ATTACK_LABEL[a]).join(', ')}">
                  ${p.attacks.map((a) => `<img src="${asset.attack(a)}" alt="">`).join('')}
                </span>
              </label>`).join('')}
          </fieldset>
          <div class="action-bar">
            <button type="button" class="btn" data-back>← Menú</button>
            <button type="submit" class="btn btn-primary" disabled>Seleccionar</button>
          </div>
        </form>
      </section>`));

    const form = $(root, 'form') as HTMLFormElement;
    const submit = $(root, '[type=submit]') as HTMLButtonElement;
    form.addEventListener('change', () => (submit.disabled = false));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = new FormData(form).get('pet');
      if (typeof value === 'string') opts.onPick(value as PetId);
    });
    $(root, '[data-back]').addEventListener('click', opts.onBack);
  };
}
