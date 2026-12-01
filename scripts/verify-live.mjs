// Проверка живого сайта после деплоя.
//
// Зачем: после `npm run deploy` нужно за минуту понять, что на хостинге именно этот
// билд, а не прошлый и не «кэш у пользователя». Проверяем:
//   1) страницы и данные отдаются 200 (редирект-цикл в .htaccess ловится как ошибка);
//   2) /version.json на сервере совпадает с локальным dist/version.json;
//   3) хешированный бандл из локального dist реально лежит на сервере.
//
// Запуск: npm run verify:live          (сравнение с только что собранным dist/)
//         SITE_URL=https://... npm run verify:live
//
// Внимание: если сборка не совпадает с задеплоенной, скрипт честно скажет «на сервере
// другая сборка» — это не ошибка сети, а признак, что dist собрали после деплоя.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const BASE = (process.env.SITE_URL || 'https://jazzcollege48.ru').replace(/\/$/, '');
const PATHS = [
  '/',
  '/index.html',
  '/news',
  '/graduates',
  '/data/graduates.json',
  '/manifest.webmanifest',
  '/sw.js',
  '/version.json',
];

let failed = 0;
const ok = (s) => `\u001b[32m${s}\u001b[0m`;
const bad = (s) => `\u001b[31m${s}\u001b[0m`;

async function fetchStatus(url) {
  try {
    // redirect: 'follow' (по умолчанию) — цикл редиректов упадёт с ошибкой, это и нужно.
    const res = await fetch(url, { headers: { 'cache-control': 'no-cache' } });
    const body = await res.text();
    return { status: res.status, body };
  } catch (error) {
    return { status: 'ERR', body: '', error: error.cause?.message || error.message };
  }
}

console.log(`Проверяю ${BASE}\n`);
for (const p of PATHS) {
  const r = await fetchStatus(BASE + p);
  const pass = r.status === 200;
  if (!pass) failed++;
  console.log(
    `${pass ? ok('  OK  ') : bad(' FAIL ')} ${String(r.status).padEnd(4)} ${p}` +
      (r.error ? `  (${r.error})` : ''),
  );
}

// Сверка сборки
if (existsSync('dist/version.json')) {
  const local = JSON.parse(readFileSync('dist/version.json', 'utf8'));
  const r = await fetchStatus(`${BASE}/version.json`);
  let remote = null;
  try {
    remote = JSON.parse(r.body);
  } catch {
    /* не JSON — уже видно по FAIL выше */
  }
  if (remote && remote.builtAt === local.builtAt) {
    console.log(
      `\n${ok('  OK  ')} сборка на сервере = локальной: v${local.version}, ${local.builtAt}, ${local.commit}`,
    );
  } else {
    failed++;
    console.log(
      `\n${bad(' FAIL ')} на сервере другая сборка.\n        локально: ${local.version} / ${local.builtAt} / ${local.commit}` +
        `\n        на сервере: ${remote ? `${remote.version} / ${remote.builtAt} / ${remote.commit}` : 'нет /version.json (старый билд?)'}`,
    );
  }

  // Хешированный бандл из локального dist должен быть доступен на сервере.
  const assets = existsSync('dist/assets') ? readdirSync('dist/assets') : [];
  const mainJs = assets.find((f) => /^main-.*\.js$/.test(f));
  if (mainJs) {
    const localBuf = readFileSync(`dist/assets/${mainJs}`);
    const localHash = createHash('sha256').update(localBuf).digest('hex');
    let res = null;
    try {
      res = await fetch(`${BASE}/assets/${mainJs}`);
    } catch (error) {
      res = { status: 'ERR', error: error.cause?.message || error.message };
    }
    if (res.status === 200) {
      const remoteHash = createHash('sha256')
        .update(Buffer.from(await res.arrayBuffer()))
        .digest('hex');
      if (remoteHash === localHash) {
        console.log(`  ${ok(' OK ')} /assets/${mainJs} — совпадает с локальным (sha256 ${localHash.slice(0, 12)}…)`);
      } else {
        failed++;
        console.log(`  ${bad('FAIL')} /assets/${mainJs} — файл на сервере ДРУГОЙ`);
      }
    } else {
      failed++;
      console.log(
        `  ${bad('FAIL')} /assets/${mainJs} — недоступен (${res.status}${res.error ? `: ${res.error}` : ''})`,
      );
    }
  }
} else {
  console.log('\n(локального dist/version.json нет — соберите проект, чтобы сверить билд)');
}

console.log(failed === 0 ? `\n${ok('Всё в порядке.')}` : `\n${bad(`Проблем: ${failed}.`)}`);
process.exit(failed === 0 ? 0 : 1);
