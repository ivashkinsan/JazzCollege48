const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.resolve(__dirname, '../src/data/database.db'));

const newLinks = [
    { title: 'Джаз на Байкале', description: 'Фестиваль джазовой музыки на Байкале', url: 'https://baikaljazz.ru' },
    { title: 'Ангарский джазовый конкурс', description: 'Конкурс при фестивале "Джаз на Байкале"', url: 'https://angarajazz.ru/competition' },
    { title: 'Детский Триумф джаза', description: 'Детский конкурс в рамках фестиваля "Триумф джаза"', url: 'https://www.jazztriumph.ru/kids/' },
    { title: 'Блюз без границ', description: 'Конкурс, проводит ГАУДО "Детский музыкальный театр «Домисолька»" (Москва)', url: '' },
    { title: 'Голос Петроджаза', description: 'Фестиваль "Петроджаз"', url: 'http://petrojazz.ru' },
    { title: 'Рояль в джазе', description: 'Конкурс в Московском училище эстрадно-джазового искусства', url: '' },
    { title: 'Играем Jazz', description: 'Конкурс в ДШИ "Камертон" (Магнитогорск)', url: 'http://kamerton-mgn.ru/contests/playjazz' },
    { title: 'Джазовая карусель', description: 'Конкурс СПбГИК', url: 'http://school@spbgik.ru', note: 'Контакт: school@spbgik.ru' },
    { title: 'Осенний марафон', description: 'Конкурс Филармонии джазовой музыки', url: 'https://jazz-hall.ru' },
    { title: 'Jazz Bird', description: 'Конкурс-фестиваль', url: 'https://www.jazz-birds.com' },
    { title: 'Фонограф-дебют', description: 'Конкурс проекта "Фонограф"', url: 'http://fonograf.net/band/debut/index.html' },
    { title: 'Gnesin-Jazz-Voice', description: 'Конкурс РГАМу им. Гнесиных', url: 'https://gnesin-academy.ru' },
    { title: 'Фортепианные мосты', description: 'Фестиваль-конкурс', url: 'https://www.pianobridges.com' },
    { title: 'Tutti-Jazz', description: 'Конкурс ДШИ «Тутти»', url: 'http://tutti_jazz@mail.ru', note: 'Контакт: tutti_jazz@mail.ru' },
    { title: 'Джаз в Москворечье', description: 'Конкурс Творческого центра «Москворечье»', url: '' },
    { title: 'J&M Voices', description: 'Конкурс J&M School', url: 'http://VK' },
    { title: 'Cinema Jazz Awards', description: 'Премия в джаз-клубе Игоря Бутмана (Москва)', url: '' },
    { title: 'Молодые поют джаз', description: 'Конкурс в рамках Moscow Jazz Festival', url: 'https://moscowjazzfest.com' },
    { title: 'Ритм-экспресс', description: 'Конкурс Центра «Форум искусств» (Екатеринбург)', url: 'http://elinaforum@gmail.com', note: 'Контакт: elinaforum@gmail.com' },
    { title: 'Lanote Jazz', description: 'Конкурс Института музыки Lanote', url: 'https://lanotemusic.ru/lanote-competition' }
];

let addedCount = 0;
let alreadyExists = 0;
let failCount = 0;

for (const link of newLinks) {
    const check = db.prepare('SELECT COUNT(*) as c FROM library_links WHERE url = ? OR title = ?')
        .get(link.url, link.title);
    if (check.c > 0) {
        alreadyExists++;
        continue;
    }

    try {
        const stmt = db.prepare('INSERT INTO library_links (title, description, url, category) VALUES (?, ?, ?, ?)');
        stmt.run(link.title, link.description, link.url ? link.url : '', 'Конкурсы и фестивали');
        addedCount++;
    } catch (err) {
        failCount++;
        console.error('Error inserting:', link.title, err.message);
    }
}

console.log('✅ Добавлено ссылок:', addedCount);
console.log('✓ Уже есть:', alreadyExists);
console.log('✗ Ошибок:', failCount);

db.close();
