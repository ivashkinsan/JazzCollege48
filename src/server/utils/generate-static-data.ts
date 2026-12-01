import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Configuration ---
const dbPath = path.resolve(process.cwd(), 'src/data/database.db');
const STATIC_DATA_DIR = path.resolve(process.cwd(), 'public/data');
// --- End Configuration ---

console.log('🚀 Generating static data...');

// Заголовки без декоративных эмодзи: title уходит в h1, meta и схемы,
// где эмодзи режут текст краулеру и снижают читаемость сниппета.
const stripEmoji = (text: string | null | undefined) =>
    text ? text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s{2,}/g, ' ').trim() : text;

// В базе часть пустых полей записана строкой "null" — приводим к настоящему null.
const cleanNull = (value: any) => (value === 'null' ? null : value);

export async function generateStaticData() {
    let db: Database.Database | null = null;
    try {
        db = new Database(dbPath);
        db.pragma('journal_mode = WAL');

        await fs.mkdir(STATIC_DATA_DIR, { recursive: true });

        // --- Helper functions to extract data ---
        const getGalleryImages = (contentId: number) => {
            const galleryStmt = db!.prepare('SELECT src, title FROM gallery_images WHERE content_id = ?');
            return galleryStmt.all(contentId).map((photo: any) => ({ src: photo.src, title: stripEmoji(photo.title) }));
        };

        const getPhotoalbumPhotos = (albumId: number) => {
            const galleryStmt = db!.prepare('SELECT src, title FROM gallery_images WHERE content_id = ?');
            return galleryStmt.all(albumId).map((photo: any) => ({
                id: '', // Frontend expects ID, but not in DB for now
                src: photo.src,
                title: photo.title
            }));
        };

        // --- Generate News Data (News + Photo Albums) ---
        const contentStmt = db.prepare("SELECT * FROM content WHERE category = 'news' ORDER BY date DESC");
        const rawContent = contentStmt.all();
        const newsData = rawContent.map((item: any) => {
            // Logic for gallery images remains the same, as it's fetched by content_id
            const ownPhotos = getGalleryImages(item.id);
            const albumPhotos = cleanNull(item.linked_photoalbum_id) ? getGalleryImages(item.linked_photoalbum_id) : [];
            
            const combinedGallery = [...ownPhotos, ...albumPhotos];
            const uniqueGallery = Array.from(new Map(combinedGallery.map((p: any) => [p.src, p])).values());

            // For photo albums, the body might be empty. This is fine.
            return {
                id: item.id.toString(),
                slug: item.slug,
                title: stripEmoji(item.title),
                date: item.date,
                description: stripEmoji(item.body?.slice(0, 250).replace(/[#*_~`]/g, '').trim()) || '',
                content: item.body,
                category: item.category,
                // Ensure photo albums also get a proper cover image from their gallery if cover_image_src is missing
                cover: item.cover_image_src 
                    ? { src: item.cover_image_src, title: item.title } 
                    : (uniqueGallery.length > 0 ? { src: uniqueGallery[0].src, title: item.title } : undefined),
                gallery: uniqueGallery,
                linked_photoalbum_id: cleanNull(item.linked_photoalbum_id),
                // Add subcategory for filtering on the frontend
                subcategory: item.subcategory 
            };
        });
        await fs.writeFile(path.join(STATIC_DATA_DIR, 'news.json'), JSON.stringify(newsData, null, 2));

        // --- Generate Afisha Data ---
        const afishaContentStmt = db.prepare("SELECT * FROM content WHERE category = 'afisha' ORDER BY date DESC");
        const rawAfisha = afishaContentStmt.all();
        const afishaData = rawAfisha.map((item: any) => ({
            id: item.id.toString(),
            slug: item.slug,
            title: stripEmoji(item.title),
            date: item.date,
            time: item.time === 'null' ? null : item.time,
            venue: item.venue === 'null' ? null : item.venue,
            content: item.body,
            category: item.category,
            cover: item.cover_image_src ? { src: item.cover_image_src, title: item.title } : undefined,
            gallery: getGalleryImages(item.id),
            linked_photoalbum_id: cleanNull(item.linked_photoalbum_id)
        }));
        await fs.writeFile(path.join(STATIC_DATA_DIR, 'afisha.json'), JSON.stringify(afishaData, null, 2));

        // --- Generate Achievements Data ---
        const achievementsStmt = db.prepare('SELECT * FROM achievements ORDER BY date DESC');
        const achievementsData = achievementsStmt.all().map((item: any) => ({
            ...item,
            title: stripEmoji(item.title),
            image: item.image_src // Adapt to frontend expectation
        }));
        await fs.writeFile(path.join(STATIC_DATA_DIR, 'achievements.json'), JSON.stringify(achievementsData, null, 2));

        // --- Generate Videos Data ---
        const videosStmt = db.prepare('SELECT * FROM videos ORDER BY date DESC');
        const videosData = videosStmt.all().map((item: any) => ({
            ...item,
            title: stripEmoji(item.title),
            videoUrl: item.video_url // Adapt to frontend expectation
        }));
        await fs.writeFile(path.join(STATIC_DATA_DIR, 'videos.json'), JSON.stringify(videosData, null, 2));

        // --- Generate Library Data ---
        const libraryLinksStmt = db.prepare('SELECT * FROM library_links ORDER BY category, title');
        const libraryLinks = libraryLinksStmt.all();
        const categoryStmt = db.prepare('SELECT DISTINCT category FROM library_links ORDER BY category');
        const categories = categoryStmt.all().map((cat: any) => cat.category);
        const cityStmt = db.prepare("SELECT DISTINCT city FROM library_links WHERE city != '' ORDER BY city");
        const cities = cityStmt.all().map((c: any) => c.city);
        const libraryData = { links: libraryLinks, categories, cities };
        await fs.writeFile(path.join(STATIC_DATA_DIR, 'library.json'), JSON.stringify(libraryData, null, 2));

        // --- Generate Graduates Data ---
        const graduatesStmt = db.prepare('SELECT * FROM graduates ORDER BY graduation_year DESC, name ASC');
        const graduatesData = graduatesStmt.all().map((item: any) => ({
            ...item,
            graduationYear: item.graduation_year, // Fix property name
            image: item.image_src, // Adapt to frontend expectation
            isFeatured: Boolean(item.is_featured)
        }));
        await fs.writeFile(path.join(STATIC_DATA_DIR, 'graduates.json'), JSON.stringify(graduatesData, null, 2));

        console.log('🎉 Static data generation complete.');

    } catch (error) {
        console.error('❌ Error generating static data:', error);
        process.exit(1); // Exit with error code
    } finally {
        if (db) {
            db.close();
        }
    }
}

// Запуск как скрипта: `tsx src/server/utils/generate-static-data.ts` — это шаг сборки
// (npm run build / npm run dev). Раньше здесь не было вызова, поэтому шаг был пустышкой:
// build «проходил», а public/data/*.json не пересобирался — правки в БД (админка/скрипты)
// до сайта не доезжали, пока их случайно не перезапишет сохранение в админке.
// Модуль импортируют сервисы NestJS — им побочный эффект не нужен, поэтому проверяем,
// что файл запущен напрямую.
const isDirectRun =
    process.argv[1] !== undefined &&
    import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
    await generateStaticData();
}
