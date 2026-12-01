import type { Attack } from '../data/attacks';
import type { PetId } from '../data/pets';

// Las imágenes viven una sola vez, dentro de la versión "Antes".
const R = '/antes/resources';

const PHOTO_FILE: Record<PetId, string> = {
  peluchin: 'peluchin.jpg',
  sazu: 'sazu.jpg',
  aren: 'aren.png',
  luna: 'luna.jpg',
  oreo: 'oreo.jpg',
  guero: encodeURIComponent('güero.jpg'),
};

export const asset = {
  photo: (id: PetId) => `${R}/mascotas/${PHOTO_FILE[id]}`,
  head: (id: PetId) => `${R}/mascotas_canvas/jugador/h_${id}.jpg`,
  enemyHead: (id: PetId) => `${R}/mascotas_canvas/enemigo/h_${id}_enemigo.webp`,
  attack: (a: Attack) => `${R}/ataques/${a === 'tijera' ? 'tijeras' : a}.webp`,
  map: `${R}/assets/mokemap_2.png`,
};

export const ATTACK_LABEL: Record<Attack, string> = {
  piedra: 'Piedra',
  papel: 'Papel',
  tijera: 'Tijera',
};

const cache = new Map<string, HTMLImageElement>();

export function image(src: string): HTMLImageElement {
  let img = cache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    cache.set(src, img);
  }
  return img;
}
