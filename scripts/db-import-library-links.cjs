// Импорт новых ссылок библиотеки из docs/library-new-links.json в SQLite.
// Идемпотентен: пропускает уже существующие (по нормализованному URL),
// работает пакетами (batch), по умолчанию --dry-run.
//
//   node scripts/db-import-library-links.cjs                 # сухой прогон, все пакеты
//   node scripts/db-import-library-links.cjs --batch=1        # сухой прогон пакета 1
//   node scripts/db-import-library-links.cjs --batch=1 --apply
//   node scripts/db-import-library-links.cjs --apply          # импортировать всё
//
// Пакет = Math.floor(id / 100) — естественная группировка обходов из исходного файла.
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, '../src/data/database.db');
const jsonPath = path.resolve(__dirname, '../docs/library-new-links.json');

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const batchArg = args.find(a => a.startsWith('--batch='));
const onlyBatch = batchArg ? Number(batchArg.split('=')[1]) : null;

// Нормализация URL для дедупликации: без схемы, без www, без хвостовых слэшей.
const norm = (u) =>
    (u || '')
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/\/+$/, '')
        .trim();

const source = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
const links = source.links;

const db = new Database(dbPath, { fileMustExist: true });
// Существующие URL уже в базе (включая старые записи), по нормализации.
const existing = new Set(
    db.prepare('SELECT url FROM library_links').all().map((r) => norm(r.url)),
);

const insert = db.prepare(
    'INSERT INTO library_links (id, title, description, url, category, city, details) VALUES (?, ?, ?, ?, ?, ?, ?)',
);

const batches = [...new Set(links.map((l) => Math.floor(l.id / 100)))].sort((a, b) => a - b);

let totalInsert = 0;
let totalSkip = 0;

const runBatch = (batch) => {
    const batchLinks = links.filter((l) => Math.floor(l.id / 100) === batch);
    const planned = [];
    for (const l of batchLinks) {
        const key = norm(l.url);
        const skipReason = !key ? 'пустой url' : existing.has(key) ? 'дубликат URL' : null;
        planned.push({ id: l.id, title: l.title, category: l.category, skipReason });
        if (!skipReason) {
            existing.add(key);
            totalInsert++;
            if (apply) {
                insert.run(l.id, l.title, l.description, l.url, l.category, l.city, l.details);
            }
        } else {
            totalSkip++;
        }
    }

    const label = apply ? '✔ ВНЕSEНО' : '· сухой прогон';
    console.log(`\n=== Пакет ${batch} (${batchLinks.length} ссылок) ${label} ===`);
    for (const p of planned) {
        const mark = p.skipReason ? '  ПРОПУСК' : '  +';
        console.log(
            `${mark} id=${p.id} [${p.category}] ${p.title}${p.skipReason ? '  (' + p.skipReason + ')' : ''}`,
        );
    }
};

const targets = onlyBatch !== null ? [onlyBatch] : batches;
const importTxn = db.transaction(() => {
    for (const b of targets) runBatch(b);
});
if (apply) {
    importTxn();
} else {
    // Сухой прогон: transaction не нужен, просто пройти по пакетам.
    for (const b of targets) runBatch(b);
}

const rows = db.prepare('SELECT COUNT(*) c FROM library_links').get().c;
const cats = db.prepare('SELECT DISTINCT category FROM library_links ORDER BY category').all().map((c) => c.category);

console.log(`\n${apply ? 'Импорт выполнен' : 'Сухой прогон (ничего не записано)'}`);
console.log(`  Вставлено: ${totalInsert}   Пропущено: ${totalSkip}`);
console.log(`  Всего строк в библиотеке: ${rows}`);
console.log(`  Категории (${cats.length}): ${cats.join(' | ')}`);

db.close();
