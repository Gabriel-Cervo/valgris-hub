/**
 * Gera os ícones do app instalável (PWA) a partir do selo do favicon.
 *   npx tsx scripts/build-icons.ts
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const seal = (padding: number) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" fill="#09080A"/>
  <g transform="translate(${padding} ${padding}) scale(${(32 - padding * 2) / 32})">
    <path d="M16 3L27.5 9.5V22.5L16 29L4.5 22.5V9.5L16 3Z" fill="none" stroke="#B5262E" stroke-width="1.8"/>
    <path d="M11 11.5L16 22L21 11.5" fill="none" stroke="#ECE6DA" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>
  </g>
</svg>`;

const out = (name: string) => fileURLToPath(new URL(`../public/icons/${name}`, import.meta.url));

await sharp(Buffer.from(seal(0))).resize(192, 192).png().toFile(out('icon-192.png'));
await sharp(Buffer.from(seal(0))).resize(512, 512).png().toFile(out('icon-512.png'));
// "maskable": o sistema corta um círculo, então o selo fica dentro da zona segura (80%)
await sharp(Buffer.from(seal(4))).resize(512, 512).png().toFile(out('icon-maskable-512.png'));
await sharp(Buffer.from(seal(2))).resize(180, 180).png().toFile(out('apple-touch-icon.png'));
console.log('Ícones gerados em public/icons/.');
