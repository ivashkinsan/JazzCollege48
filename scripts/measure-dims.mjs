import sharp from 'sharp';
import fs from 'node:fs';

const files = process.argv.slice(2);
for (const f of files) {
  const meta = await sharp(f).metadata();
  console.log(`${f} ${meta.width}x${meta.height}`);
}

console.log('vipuskniki:', fs.readdirSync('public/vipuskniki').join(' | '));
