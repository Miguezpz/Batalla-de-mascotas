import { $, html, type Screen } from '../router';
import { asset, ATTACK_LABEL, PHOTO_SIZES, photoImg, setPhoto } from '../assets';
import { getPet, PETS, type PetId } from '../../data/pets';
import type { Attack } from '../../data/attacks';

/** Ataques agrupados con su cantidad, en orden de aparición: Piedra ×2, Papel ×1… */
function countAttacks(attacks: readonly Attack[]): [Attack, number][] {
  const counts = new Map<Attack, number>();
  for (const a of attacks) counts.set(a, (counts.get(a) ?? 0) + 1);
  return [...counts];
}

export function pickPetScreen(opts: { subtitle: string; onPick: (id: PetId) => void; onBack: () => void }): Screen {
  return (root) => {
    root.append(html(`
      <section class="screen pick-screen">
        <h1 class="title" tabindex="-1">Elige tu mascota</h1>
        <p class="lead">${opts.subtitle}</p>
        <form class="pet-form">
          <fieldset class="pet-grid">
            <legend class="sr-only">Mascotas</legend>
            ${PETS.map((p) => `
              <label class="card pet-card">
                <input type="radio" name="pet" value="${p.id}" class="sr-only">
                ${photoImg(p.id, PHOTO_SIZES.card)}
                <span class="pet-name">${p.name}</span>
                <span class="pet-attacks" aria-label="Ataques: ${p.attacks.map((a) => ATTACK_LABEL[a]).join(', ')}">
                  ${p.attacks.map((a) => `<img src="${asset.attack(a)}" alt="">`).join('')}
                </span>
              </label>`).join('')}
          </fieldset>
          <aside class="card pet-detail" aria-hidden="true">
            <p class="pet-detail-empty">Elige una mascota para ver sus ataques.</p>
            <div class="pet-detail-body" hidden>
              <img class="pet-detail-photo" width="400" height="390" decoding="async" alt="">
              <p class="pet-detail-name"></p>
              <ul class="pet-detail-attacks"></ul>
            </div>
          </aside>
          <div class="action-bar">
            <button type="button" class="btn" data-back>← Menú</button>
            <button type="submit" class="btn btn-primary" disabled>Elegir</button>
          </div>
        </form>
      </section>`));

    const form = $(root, 'form') as HTMLFormElement;
    const submit = $(root, '[type=submit]') as HTMLButtonElement;
    const detail = $(root, '.pet-detail');

    const selected = (): PetId | null => {
      const value = new FormData(form).get('pet');
      return typeof value === 'string' ? (value as PetId) : null;
    };

    form.addEventListener('change', () => {
      const id = selected();
      if (!id) return;
      const pet = getPet(id);
      submit.disabled = false;
      submit.textContent = `Elegir a ${pet.name}`;

      $(detail, '.pet-detail-empty').hidden = true;
      $(detail, '.pet-detail-body').hidden = false;
      setPhoto($(detail, '.pet-detail-photo') as HTMLImageElement, id, PHOTO_SIZES.detail);
      $(detail, '.pet-detail-name').textContent = pet.name;
      $(detail, '.pet-detail-attacks').replaceChildren(
        html(countAttacks(pet.attacks)
          .map(([a, n]) => `<li><img src="${asset.attack(a)}" alt="">${ATTACK_LABEL[a]}<b>×${n}</b></li>`)
          .join('')),
      );
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = selected();
      if (id) opts.onPick(id);
    });
    $(root, '[data-back]').addEventListener('click', opts.onBack);
  };
}
