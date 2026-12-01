import sharp from 'sharp';
import fs from 'node:fs';

const news = JSON.parse(fs.readFileSync('public/data/news.json', 'utf8'));
const afisha = JSON.parse(fs.readFileSync('public/data/afisha.json', 'utf8'));

for (const item of news.slice(0, 6)) {
  const src = item.cover?.src;
  if (!src) { console.log(`${item.title}: no cover`); continue; }
  const p = 'public' + src.replace(/^\/+/, '/');
  if (!fs.existsSync(p)) { console.log(`${src}: MISSING`); continue; }
  const m = await sharp(p).metadata();
  console.log(`${src} ${m.width}x${m.height}`);
}

for (const item of afisha.slice(0, 4)) {
  const src = item.cover?.src;
  if (!src) { console.log(`${item.title}: no cover`); continue; }
  const p = 'public' + src.replace(/^\/+/, '/');
  if (!fs.existsSync(p)) { console.log(`${src}: MISSING`); continue; }
  const m = await sharp(p).metadata();
  console.log(`${src} ${m.width}x${m.height}`);
}
