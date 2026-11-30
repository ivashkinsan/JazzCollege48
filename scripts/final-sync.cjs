const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, '../src/data/database.db');
const db = new Database(dbPath, { fileMustExist: true, readonly: true });

console.log('🔄 Финальная синхронизация библиотеки...\n');

// Получаю данные из БД
const links = db.prepare('SELECT id, title, description, url, category, city, details FROM library_links ORDER BY category, title').all();
const categories = db.prepare('SELECT DISTINCT category FROM library_links ORDER BY category').all().map(c => c.category);
const cities = db.prepare("SELECT DISTINCT city FROM library_links WHERE city != '' ORDER BY city").all().map(c => c.city);

const libraryData = { links, categories, cities };

// Записываю в public/data
const publicDir = path.resolve(__dirname, '../public/data');
fs.mkdirSync(publicDir, { recursive: true });
const publicPath = path.join(publicDir, 'library.json');
fs.writeFileSync(publicPath, JSON.stringify(libraryData, null, 2));
console.log(`✓ public/data/library.json: ${links.length} ссылок, ${categories.length} категорий, ${cities.length} городов`);

// Записываю в dist/data (для бэкапа)
const distDir = path.resolve(__dirname, '../dist/data');
fs.mkdirSync(distDir, { recursive: true });
const distPath = path.join(distDir, 'library.json');
fs.writeFileSync(distPath, JSON.stringify(libraryData, null, 2));
console.log(`✓ dist/data/library.json: ${links.length} ссылок`);

console.log('\n📝 Категории:');
categories.forEach(cat => console.log(`  - ${cat}`));

console.log('\n📍 Города:');
cities.forEach(city => console.log(`  - ${city}`));

console.log('\n🎉 Синхронизация завершена!');

db.close();
