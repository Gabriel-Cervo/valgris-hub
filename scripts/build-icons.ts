/**
 * Gera os ícones do app instalável (PWA) a partir do selo do favicon.
 *   npx tsx scripts/build-icons.ts
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const seal = (padding: number) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" fill="#0b0b0b"/>
  <g transform="translate(${padding} ${padding}) scale(${(32 - padding * 2) / 32})">
    <rect x="2" y="2" width="28" height="28" fill="none" stroke="#ffe600" stroke-width="2.5"/>
    <path d="M10 10L16 23L22 10" fill="none" stroke="#f2f2f2" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter"/>
  </g>
</svg>`;

const out = (name: string) => fileURLToPath(new URL(`../public/icons/${name}`, import.meta.url));

await sharp(Buffer.from(seal(0))).resize(192, 192).png().toFile(out('icon-192.png'));
await sharp(Buffer.from(seal(0))).resize(512, 512).png().toFile(out('icon-512.png'));
// "maskable": o sistema corta um círculo, então o selo fica dentro da zona segura (80%)
await sharp(Buffer.from(seal(4))).resize(512, 512).png().toFile(out('icon-maskable-512.png'));
await sharp(Buffer.from(seal(2))).resize(180, 180).png().toFile(out('apple-touch-icon.png'));
console.log('Ícones gerados em public/icons/.');
