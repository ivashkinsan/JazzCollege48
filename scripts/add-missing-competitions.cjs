const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, '../src/data/database.db');
const db = new Database(dbPath);

console.log('Добавляю недостающие конкурсы...');

const newComp = [
    { title: 'Рояль в джазе', city: 'Москва', description: 'Конкурс-фестиваль, автор: Игорь Бриль (Народный артист России). 12 номинаций вокального и инструментального исполнительства. Возраст: 7-38 лет.', details: 'Цель: популяризация джаза, освещение новых направлений, открытие новых талантов и обмен опытом между джазовыми музыкантами и преподавателями России.\nМесто проведения: Москва — концертный зал МЭДИ.\nВозраст: от 7 до 38 лет в каждой номинации.' },
    { title: 'Джаз в Москворечье', city: 'Москва', description: 'Конкурс Творческого центра «Москворечье». Возраст: от 14 лет. Категории: «Инструментал-джаз» и «Вокал-джаз».', details: 'Цель: помогать раскрывать таланты молодых исполнителей, предусматривать обмен творческим опытом, профессиональное общение между музыкантами и педагогами.' },
    { title: 'Cinema Jazz Awards', city: 'Москва', description: 'Премия в джаз-клубе Игоря Бутмана. Назначена для джазовых ансамблей, дуэтов, квартетов.', details: 'По традиции премии, состязание проходит среди четырех претендентов, которым предстоит озвучивать один из мировых шедевров немого кино.' }
];

for (const c of newComp) {
    const check = db.prepare('SELECT COUNT(*) as n FROM library_links WHERE title = ?').get(c.title);
    if (check.n > 0) {
        console.log(`✓ Уже есть: ${c.title}`);
        continue;
    }
    const stmt = db.prepare('INSERT INTO library_links (title, description, url, category, city, details) VALUES (?, ?, ?, ?, ?, ?)');
    stmt.run(c.title, c.description, '', 'Конкурсы и фестивали', c.city, c.details);
    console.log(`✅ Добавлено: ${c.title} [г. ${c.city}]`);
}

console.log('\nПерегенерация public/data/library.json...');
const links = db.prepare('SELECT id, title, description, url, category, city, details FROM library_links ORDER BY category, title').all();
const categories = db.prepare('SELECT DISTINCT category FROM library_links ORDER BY category').all().map(c => c.category);
const cities = db.prepare("SELECT DISTINCT city FROM library_links WHERE city != '' ORDER BY city").all().map(c => c.city);
const libraryData = { links, cities, categories };

const publicDir = path.resolve(__dirname, '../public/data');
fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, 'library.json'), JSON.stringify(libraryData, null, 2));
console.log('✅ public/data/library.json обновлен');

// Dist — отдельная сборка, здесь не трогаем

console.log('\n🎉 Все конкурсы добавлены!');
db.close();
