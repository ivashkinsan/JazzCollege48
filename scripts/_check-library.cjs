// Временная проверка: проблемные строки.
const D = require('better-sqlite3');
const path = require('path');
const db = new D(path.resolve(__dirname, '../src/data/database.db'));

console.log('— Пустые/не-HTTP url —');
db.prepare("SELECT id, title, url, category FROM library_links WHERE NOT (url LIKE 'http%')").all().forEach((r) =>
    console.log(` id=${r.id} [${r.category}] "${r.title}" url="${r.url}"`),
);

console.log('— Дубликаты url —');
const dup = db.prepare('SELECT url, GROUP_CONCAT(id) ids, COUNT(*) c FROM library_links GROUP BY url HAVING c > 1').all();
dup.forEach((d) => console.log(` url="${d.url}" ids=${d.ids} count=${d.c}`));

db.close();
