import sharp from 'sharp';
import { resolve } from 'node:path';

/**
* Генератор og-image.png (1200×630) из существующего бренд-лого.
* Запускается перед `vite build` (см. package.json), кладёт файл в public/ → попадает в dist/.
* og:image обязана быть в public/, иначе все шеры в соцсетях и мессенджерах идут без картинки
* (в репозитории файла не было → https://jazzcollege48.ru/og-image.png отдавал 404 / HTML).
*/

const W = 1200;
const H = 630;
const GOLD = '#D4AF37';
const BG = '#0a0a0a';

const pub = resolve(process.cwd(), 'public');
const logoPath = resolve(pub, 'Logo/Лого_full.png');

// Фон: радиальное золотое свечение по центру + тонкая золотая рамка.
const background = Buffer.from(
  `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="glow" cx="50%" cy="42%" r="70%">
        <stop offset="0%" stop-color="#1c1710"/>
        <stop offset="55%" stop-color="#100d09"/>
        <stop offset="100%" stop-color="${BG}"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <rect x="18" y="18" width="${W - 36}" height="${H - 36}" fill="none" stroke="${GOLD}" stroke-opacity="0.35" stroke-width="2"/>
  </svg>`,
);

const logo = sharp(logoPath).resize({ height: H - 96, width: W - 96, fit: 'contain' });

await sharp({
  create: { width: W, height: H, channels: 4, background: BG },
})
  .composite([
    { input: background, top: 0, left: 0 },
    { input: await logo.toBuffer(), top: 48, left: 48 },
  ])
  .png({ quality: 85 })
  .toFile(resolve(pub, 'og-image.png'));

console.log('✅ public/og-image.png (1200×630)');
