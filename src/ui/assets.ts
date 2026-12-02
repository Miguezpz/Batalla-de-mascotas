import type { Attack } from '../data/attacks';
import type { PetId } from '../data/pets';
import papel from '../assets/ataques/papel.svg';
import piedra from '../assets/ataques/piedra.svg';
import tijera from '../assets/ataques/tijera.svg';

// Imágenes optimizadas de esta versión (WebP), generadas con `npm run images`
// a partir de los originales de "Antes", que siguen intactos.
// Los íconos de ataque son propios de esta versión (src/assets/ataques).
const IMG = '/img';

const ATTACK_ICON: Record<Attack, string> = { piedra, papel, tijera };

/** Ancho con que se ve cada foto, para que el navegador elija 400 u 800 px. */
export const PHOTO_SIZES = {
  card: '(min-width: 1024px) 250px, (min-width: 640px) 240px, 45vw',
  detail: '300px',
  fighter: '(min-width: 1024px) 230px, 64px',
} as const;

export const asset = {
  photo: (id: PetId) => `${IMG}/photos/${id}-400.webp`,
  photoSrcset: (id: PetId) => `${IMG}/photos/${id}-400.webp 400w, ${IMG}/photos/${id}-800.webp 800w`,
  head: (id: PetId) => `${IMG}/heads/${id}.webp`,
  enemyHead: (id: PetId) => `${IMG}/heads/${id}-enemigo.webp`,
  attack: (a: Attack) => ATTACK_ICON[a],
  map: `${IMG}/mapa.webp`,
};

/** `<img>` de una foto con srcset; width/height reservan el espacio mientras carga. */
export function photoImg(id: PetId, sizes: string, attrs = ''): string {
  return `<img src="${asset.photo(id)}" srcset="${asset.photoSrcset(id)}" sizes="${sizes}" width="400" height="390" decoding="async" alt="" ${attrs}>`;
}

/** Pone en un `<img>` existente la foto de una mascota (p. ej. el panel de detalle). */
export function setPhoto(img: HTMLImageElement, id: PetId, sizes: string): void {
  img.sizes = sizes;
  img.srcset = asset.photoSrcset(id);
  img.src = asset.photo(id);
}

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

const warm: HTMLImageElement[] = [];

/**
 * Descarga en segundo plano lo que piden las pantallas siguientes (fotos de
 * "Elige tu mascota", cabezas y mapa), cuando el navegador esté libre.
 * Las cabezas y el mapa quedan en el caché de `image()`, listos para el canvas.
 */
export function preloadGameImages(pets: readonly PetId[]): void {
  const run = () => {
    for (const id of pets) {
      const img = new Image();
      img.decoding = 'async';
      img.sizes = PHOTO_SIZES.card;
      img.srcset = asset.photoSrcset(id);
      img.src = asset.photo(id);
      warm.push(img);
    }
    image(asset.map);
    for (const id of pets) {
      image(asset.head(id));
      image(asset.enemyHead(id));
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 2000 });
  else setTimeout(run, 300);
}
