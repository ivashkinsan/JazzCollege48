const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, '../src/data/database.db');
const db = new Database(dbPath);

console.log('🚀 Запуск миграции библиотечной таблицы...');

// Проверяем, есть ли уже новые колонки
const tableInfo = db.prepare("PRAGMA table_info(library_links)").all();
const hasCity = tableInfo.some(col => col.name === 'city');
const hasDetails = tableInfo.some(col => col.name === 'details');

if (!hasCity) {
    console.log('Добавляю колонку city...');
    db.exec('ALTER TABLE library_links ADD COLUMN city TEXT;');
} else {
    console.log('colonne city уже существует.');
}

if (!hasDetails) {
    console.log('Добавляю колонку details...');
    db.exec('ALTER TABLE library_links ADD COLUMN details TEXT;');
} else {
    console.log('colonne details уже существует.');
}

// Обновляю конкурсы с новой информацией
const competitions = [
    {
        title: 'Джаз на Байкале',
        city: 'Иркутск',
        details: 'Впервые прошёл в 2006 году. Места проведения: Иркутск и Иркутская область. Возрастные группы: 7-12, 13-17, 18-25, 25+. Особенность: выступления со мировыми мэтрами джаза'
    },
    {
        title: 'Ангарский джазовый конкурс',
        city: 'Ангарск',
        details: 'Конкурс при фестивале "Джаз на Байкале"'
    },
    {
        title: 'Детский Триумф джаза',
        city: 'Москва',
        details: 'Начался в 2015 г. в рамках фестиваля "Триумф джаза" (Народный артист России Игорь Бутман). Возраст: 7-17 лет (младшая: 7-12, старшая: 13-17). Категории: сольные инструментальные и вокальные, ансамбли, оркестры. Цель: объединить талантливых юных джазменов, открыть новые таланты'
    },
    {
        title: 'Блюз без границ',
        city: 'Москва',
        details: 'Проводит ГАУДО "Детский музыкальный театр «Домисолька»". Возраст: 6-18 лет (Москва, МО и регионы). Цель: продвижение патриотических культурных ценностей, знакомство с деятелями музыки, театра и литературы'
    },
    {
        title: 'Голос Петроджаза',
        city: 'Санкт-Петербург',
        details: 'Международный конкурс в рамках одноимённого фестиваля. Возраст: от 14 лет. Категории: Лучший соло вокалист, Лучший ансамбль. Для уже состоявшихся исполнителей'
    },
    {
        title: 'Рояль в джазе',
        city: 'Москва',
        details: 'Автор: Народный артист России Игорь Бриль. 12 номинаций вокального и инструментального исполнительства. Возраст: 7-38 лет. Цель: популяризация джаза, открытие талантов'
    },
    {
        title: 'Играем Jazz',
        city: 'Магнитогорск',
        details: 'Международный детский фестиваль-конкурс раз в 2 года. Возраст: <10 и до 18 лет. Председатель жюри Даниил Крамер. Цель: взращивание юных талантов'
    },
    {
        title: 'Джазовая карусель',
        city: 'Санкт-Петербург',
        details: 'С 2014 года. Возраст: 6-18 лет (РФ и зарубежные участники). Категории: вокал, инструменты, компьютерная и электронная музыка. Цель: выявление одарённых детей и молодёжи'
    },
    {
        title: 'Осенний марафон',
        city: 'Санкт-Петербург',
        details: 'С 1991 г. (название с 1995 г.). Филармония джазовой музыки и Давид Голощек. Цель: продвижение молодых талантов (вокал и инструментал). Возраст: до 36 лет'
    },
    {
        title: 'Jazz Bird',
        city: 'Москва',
        details: 'Международный открытый конкурс. Цель: выявить и поддержать перспективных вокалистов и инструменталистов. Возраст: от 7 лет (верхний порог отсутствует)'
    },
    {
        title: 'Фонограф-дебют',
        city: 'Москва',
        details: 'Организатор: Сергей Жилин (Народный артист). Возраст: 6-17 лет. Открыт для детей из интернатов и детских домов'
    },
    {
        title: 'Gnesin-Jazz-Voice',
        city: 'Москва',
        details: '6-й фестиваль-конкурс. Цель: популяризация вокально-джазовых направлений. Возраст: 6-30 лет'
    },
    {
        title: 'Фортепианные мосты',
        city: 'Санкт-Петербург',
        details: 'С 2011 г. Номинации: соло и ансамбль. Возраст: от 18 лет. Цель: дать возможность продемонстрировать навыки'
    },
    {
        title: 'Tutti-Jazz',
        city: 'Москва',
        details: 'Международный фестиваль. Категории: детская (6-17 лет), взрослая (18+). Цель: открытие талантов вокалистов и инструменталистов'
    },
    {
        title: 'Джаз в Москворечье',
        city: 'Москва',
        details: 'Возраст: от 14 лет. Категории: Инструментал-джаз, Вокал-джаз'
    },
    {
        title: 'J&M Voices',
        city: 'Санкт-Петербург',
        details: '7-й конкурс Школы J&M School. Возраст: от 6 лет. Номинации: современная эстрадно-джазовая музыка, джаз'
    },
    {
        title: 'Cinema Jazz Awards',
        city: 'Москва',
        details: 'Премия в джаз-клубе Игоря Бутмана. Для ансамблей, дуэтов, квартетов'
    },
    {
        title: 'Молодые поют джаз',
        city: 'Москва',
        details: 'Каждый первый вторник месяца в джаз-клубе Игоря Бутмана. Без возрастных ограничений. Зрители участвуют в определении лучших'
    },
    {
        title: 'Ритм-экспресс',
        city: 'Екатеринбург',
        details: 'Всероссийский фестиваль-конкурс: джаз и эстрада. Возраст: 7-25 лет. Направления: соло, ансамбль, оркестр, хор'
    },
    {
        title: 'Lanote Jazz',
        city: 'Онлайн',
        details: 'Международный конкурс. Категории: вокал, инструменты эстрадного оркестра, акустическая гитара в джазе, Jazz Lovers'
    }
];

console.log(`🔄 Обновляю ${competitions.length} записей...`);
let updated = 0;
let notFound = 0;

for (const comp of competitions) {
    const stmt = db.prepare('SELECT id FROM library_links WHERE title = ? AND category = ?');
    const row = stmt.get(comp.title, 'Конкурсы и фестивали');
    if (row) {
        const updateStmt = db.prepare('UPDATE library_links SET city = ?, details = ? WHERE id = ?');
        updateStmt.run(comp.city, comp.details, row.id);
        updated++;
        console.log(`✓ Обновлено: ${comp.title} [г. ${comp.city}]`);
    } else {
        notFound++;
        console.log(`✗ Не найдено: ${comp.title}`);
    }
}

console.log(`\n✅ Итого обновлено: ${updated}`);
console.log(`✗ Не найдено: ${notFound}`);

// Перегенерирую JSON
const links = db.prepare('SELECT id, title, description, url, category, city, details FROM library_links ORDER BY category, title').all();
const categories = db.prepare('SELECT DISTINCT category FROM library_links ORDER BY category').all().map(c => c.category);
const cities = db.prepare("SELECT DISTINCT city FROM library_links WHERE city != '' ORDER BY city").all().map(c => c.city);
const libraryData = { links, cities, categories };

const dir = path.resolve(__dirname, '../public/data');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'library.json'), JSON.stringify(libraryData, null, 2));

const distDir = path.resolve(__dirname, '/../dist/data');
fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(path.join(distDir, 'library.json'), JSON.stringify(libraryData, null, 2));

console.log('\n🎉 Миграция завершена!');
console.log('📝 Категории:', categories.length);
const cnt = db.prepare("SELECT COUNT(*) as cnt FROM library_links WHERE city != ''").get();
console.log('📍 Города:', cnt.cnt, 'записей с городами');
db.close();
