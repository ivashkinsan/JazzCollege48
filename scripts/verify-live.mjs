// Проверка живого сайта после деплоя.
//
// Отвечает на два вопроса:
//   1) сайт вообще открывается — страницы, данные и бандл, на который ссылается живой
//      HTML, отдаются с кодом 200 (редирект-цикл в .htaccess виден как ошибка);
//   2) какая сборка лежит на хостинге — /version.json на сервере против локального
//      dist/version.json.
//
// Запуск: npm run verify:live
//         SITE_URL=https://... npm run verify:live
//         STRICT_BUILD=1 npm run verify:live   — расхождение сборок считать ошибкой
//
// Почему сверка сборки по умолчанию не ошибка: при хотфиксе одного файла
// (npm run deploy:htaccess) локальный dist/ остаётся от прошлой сборки — это нормально.
// Строгий режим нужен после полного `npm run deploy`.

import { readFileSync, existsSync } from 'node:fs';

const BASE = (process.env.SITE_URL || 'https://jazzcollege48.ru').replace(/\/$/, '');
const STRICT_BUILD = process.env.STRICT_BUILD === '1';
const PAGES = ['/', '/index.html', '/news', '/graduates', '/afisha', '/data/graduates.json', '/manifest.webmanifest', '/version.json'];

let failed = 0;
let warned = 0;
const ok = (s) => `\u001b[32m${s}\u001b[0m`;
const bad = (s) => `\u001b[31m${s}\u001b[0m`;
const warn = (s) => `\u001b[33m${s}\u001b[0m`;

async function get(p, asText = false) {
  try {
    const res = await fetch(BASE + p, { headers: { 'cache-control': 'no-cache' } });
    const body = asText && res.status === 200 ? await res.text() : '';
    return { status: res.status, body };
  } catch (error) {
    return { status: 'ERR', body: '', error: error.cause?.message || error.message };
  }
}

console.log(`Проверяю ${BASE}\n`);

// --- 1. Доступность страниц и данных -----------------------------------------
console.log('Доступность (цикл редиректов ловится здесь):');
for (const p of PAGES) {
  const r = await get(p);
  const pass = r.status === 200;
  if (!pass) failed++;
  console.log(`  ${pass ? ok(' OK ') : bad('FAIL')} ${String(r.status).padEnd(4)} ${p}${r.error ? `  (${r.error})` : ''}`);
}

// --- 2. Живой HTML и бандл, на который он ссылается ---------------------------
console.log('\nЦелостность сборки на сервере:');
const index = await get('/index.html', true);
if (index.status !== 200) {
  failed++;
  console.log(`  ${bad('FAIL')} /index.html недоступен (${index.status}) — дальше проверять нечего`);
} else {
  const bundle = index.body.match(/src="[^"]*?(assets\/[^"]+\.js)"/);
  if (!bundle) {
    warned++;
    console.log(`  ${warn('WARN')} в живом index.html не найден подключаемый бандл из /assets/`);
  } else {
    const r = await get('/' + bundle[1]);
    const pass = r.status === 200;
    if (!pass) failed++;
    console.log(`  ${pass ? ok(' OK ') : bad('FAIL')} ${String(r.status).padEnd(4)} /${bundle[1]} (подключён в живом HTML)`);
  }
  const metas = [...index.body.matchAll(/<meta name="(app-version|build-time)" content="([^"]+)"/g)];
  console.log(`  ${metas.length ? ok(' OK ') : warn('WARN')} мета сборки в HTML: ${metas.map((m) => `${m[1]}=${m[2]}`).join(', ') || 'нет'}`);
}

// --- 3. Сверка со локальным dist (не ошибка, если не STRICT_BUILD) ------------
if (existsSync('dist/version.json')) {
  console.log('\nСверка с локальным dist/:');
  const local = JSON.parse(readFileSync('dist/version.json', 'utf8'));
  const r = await get('/version.json', true);
  let remote = null;
  try {
    remote = JSON.parse(r.body);
  } catch {
    /* пусто — видно по FAIL выше */
  }
  const same = remote && remote.builtAt === local.builtAt;
  const mark = same ? ok(' OK ') : STRICT_BUILD ? bad('FAIL') : warn('WARN');
  if (!same && STRICT_BUILD) failed++;
  else if (!same) warned++;
  console.log(`  ${mark} на сервере: ${remote ? `${remote.version} / ${remote.builtAt} / ${remote.commit}` : 'нет данных'}`);
  console.log(`       локально:  ${local.version} / ${local.builtAt} / ${local.commit}`);
  if (!same) {
    console.log('       (для хотфикса одного файла это нормально; для полного деплоя — повод перезалить)');
  }
} else {
  console.log('\n(локального dist/version.json нет — соберите проект, чтобы сверять сборку)');
}

console.log(
  failed === 0
    ? `\n${ok('Сайт работает.')}${warned ? ` Предупреждений: ${warned}.` : ''}`
    : `\n${bad(`Проблем: ${failed}.`)}${warned ? ` Предупреждений: ${warned}.` : ''}`,
);
process.exit(failed === 0 ? 0 : 1);
