// Убираем декоративные эмодзи из подписей фотоальбомов в манифесте фото.
// Подписи уходят в alt/подписи галерей, эмодзи режут текст краулеру.
import fs from 'node:fs';

const path = 'src/data/media-manifest.json';
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu;

const data = JSON.parse(fs.readFileSync(path, 'utf8'));

let changed = 0;
const walk = (node) => {
  if (Array.isArray(node)) {
    node.forEach(walk);
    return;
  }
  if (node && typeof node === 'object') {
    for (const key of Object.keys(node)) {
      const value = node[key];
      if (typeof value === 'string') {
        const cleaned = value.replace(EMOJI, '').replace(/\s{2,}/g, ' ').trim();
        if (cleaned !== value) {
          node[key] = cleaned;
          changed += 1;
        }
      } else {
        walk(value);
      }
    }
  }
};

walk(data);
fs.writeFileSync(path, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log(`✅ media-manifest.json: поправлено полей: ${changed}`);
