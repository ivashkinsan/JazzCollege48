const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.resolve(__dirname, '../src/data/database.db'), { fileMustExist: true });

console.log('Добавляю новую категорию "Образовательные учреждения"...');

// Проверяю, есть ли уже хотя бы одна запись с этим названием
const existing = db.prepare('SELECT COUNT(*) as n FROM library_links WHERE category = ?').get('Образовательные учреждения');
if (existing.n > 0) {
  console.log('✓ Категория "Образовательные учреждения" уже существует в БД.');
  db.close();
  process.exit(0);
}

// Добавляю первую ссылку с новой категорией
const seedTitle = 'Пример образовательного учреждения';
const seedDescription = 'Образовательные учреждения — список полезных вузов, школ и курсов.';
const seedUrl = 'https://example.edu';
const seedCategory = 'Образовательные учреждения';

console.log('Выполняю INSERT...');
const stmt = db.prepare(`
    INSERT INTO library_links (title, description, url, category)
    VALUES (?, ?, ?, ?)
`);

const { lastInsertRowid } = stmt.run(seedTitle, seedDescription, seedUrl, seedCategory);
console.log(`✅ Добавлена seed-ссылка (id=${lastInsertRowid}): ${seedTitle} [${seedCategory}]`);

// Проверяю текущее состояние
const categories = db.prepare('SELECT DISTINCT category FROM library_links ORDER BY category').all();
console.log('=== Категории после seeding ===');
categories.forEach((c) => console.log(`  - ${c.category}`));

console.log(`✅ Добавлена seed-ссылка (id=${result.lastInsertRowid}), категория "Образовательные учреждения"`);

// Проверяю текущее состояние
const categories = db.prepare('SELECT DISTINCT category FROM library_links ORDER BY category').all();
console.log('=== Категории после seeding ===');
categories.forEach(c => console.log(`  - ${c.category}`));

db.close();
