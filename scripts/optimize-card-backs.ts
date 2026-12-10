/**
 * Gera versões WebP dos versos de carta (`public/assets/card-backs/*.png`).
 * A galeria usa o WebP (bem menor); o PNG fica como reserva para navegadores sem WebP.
 *
 *   npm run optimize:images
 */
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const dir = fileURLToPath(new URL('../public/assets/card-backs', import.meta.url));
let before = 0;
let after = 0;

for (const name of readdirSync(dir).filter((f) => f.endsWith('.png'))) {
  const src = join(dir, name);
  const out = join(dir, name.replace(/\.png$/, '.webp'));
  // Qualidade alta com alfa preservado: a arte vai para a impressão A4 também
  await sharp(src).webp({ quality: 88, alphaQuality: 95, effort: 6 }).toFile(out);
  before += statSync(src).size;
  after += statSync(out).size;
}

const kb = (n: number) => `${Math.round(n / 1024)} kB`;
console.log(`Versos: ${kb(before)} em PNG -> ${kb(after)} em WebP (${Math.round((1 - after / before) * 100)}% menor).`);
