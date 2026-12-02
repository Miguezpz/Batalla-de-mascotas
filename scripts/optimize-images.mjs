// Genera las imágenes optimizadas de "Ahora" en public/img a partir de los
// originales de "Antes" (public/antes/resources), que no se modifican.
//
//   npm run images
//
// - Fotos: WebP de 400 y 800 px de ancho (para srcset).
// - Cabezas (jugador y enemigo): WebP de 192 px; se ven a 44-80 px CSS,
//   así que alcanza para pantallas de densidad 2x.
// - Mapa: WebP del mismo tamaño (600×445).
import { mkdir, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'public/antes/resources');
const OUT = join(root, 'public/img');

const PHOTO_FILE = {
  peluchin: 'peluchin.jpg',
  sazu: 'sazu.jpg',
  aren: 'aren.png',
  luna: 'luna.jpg',
  oreo: 'oreo.jpg',
  guero: 'güero.jpg',
};
const PHOTO_WIDTHS = [400, 800];
const HEAD_SIZE = 192;

const jobs = [];
for (const [id, file] of Object.entries(PHOTO_FILE)) {
  for (const w of PHOTO_WIDTHS) {
    jobs.push([`mascotas/${file}`, `photos/${id}-${w}.webp`, (s) => s.resize({ width: w }).webp({ quality: w > 400 ? 70 : 78 })]);
  }
  jobs.push([`mascotas_canvas/jugador/h_${id}.jpg`, `heads/${id}.webp`, (s) => s.resize(HEAD_SIZE, HEAD_SIZE).webp({ quality: 82 })]);
  jobs.push([
    `mascotas_canvas/enemigo/h_${id}_enemigo.webp`,
    `heads/${id}-enemigo.webp`,
    (s) => s.resize(HEAD_SIZE, HEAD_SIZE).webp({ quality: 82 }),
  ]);
}
jobs.push(['assets/mokemap_2.png', 'mapa.webp', (s) => s.webp({ quality: 88 })]);

const originals = new Set();
let before = 0;
let after = 0;
for (const [from, to, transform] of jobs) {
  const input = join(SRC, from);
  const output = join(OUT, to);
  await mkdir(dirname(output), { recursive: true });
  await transform(sharp(input)).toFile(output);
  const [a, b] = [(await stat(input)).size, (await stat(output)).size];
  if (!originals.has(input)) before += a;
  originals.add(input);
  after += b;
  console.log(`${to.padEnd(28)} ${(b / 1024).toFixed(1).padStart(6)} KB  (original ${(a / 1024).toFixed(0)} KB)`);
}
console.log(`\nOriginales: ${(before / 1024).toFixed(0)} KB · generadas (todas las variantes): ${(after / 1024).toFixed(0)} KB`);
