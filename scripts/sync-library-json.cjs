const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, '../src/data/database.db');
const db = new Database(dbPath, { fileMustExist: true, readonly: true });

const links = db.prepare('SELECT * FROM library_links ORDER BY category, title').all();
const categories = db.prepare('SELECT DISTINCT category FROM library_links ORDER BY category').all().map(c => c.category);
const libraryData = { links, categories };
const jsonStr = JSON.stringify(libraryData, null, 2);

publicDir = path.resolve(__dirname, '../public/data');
distDir = path.resolve(__dirname, '../dist/data');

fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, 'library.json'), jsonStr);

fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(path.join(distDir, 'library.json'), jsonStr);

console.log('✅ Обновление завершено: public/data/library.json и dist/data/library.json');
console.log('  — Ссылок:', links.length);
console.log('  — Категорий:', categories.length);
console.log('  — Список категорий:', categories.join(', '));

db.close();
