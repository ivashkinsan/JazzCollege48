import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
* Генератор sitemap.xml.
* Запускается ДО `vite build` (см. package.json → "build"), читает public/data/*.json.
* Файл попадает в dist/ (public/ копируется в dist/) — это обязательно,
* потому что scripts/deploy.js делает clearWorkingDir() и стирает всё, что загружено руками.
*
* Из sitemap исключены: /videos2 (дубль /videos), /department (тонкий контент, осиротевший),
* /admin.html, /data/, служебные PWA-файлы.
*/

const SITE = 'https://jazzcollege48.ru';
const pub = resolve(process.cwd(), 'public');

type NewsItem = { slug: string; date?: string };
type DateItem = { date?: string };

function readJson<T>(file: string): T[] {
  const p = resolve(pub, file);
  if (!existsSync(p)) return [];
  return JSON.parse(readFileSync(p, 'utf8')) as T[];
}

const news = readJson<NewsItem>('data/news.json');
const afisha = readJson<DateItem>('data/afisha.json');
const achievements = readJson<DateItem>('data/achievements.json');
const graduates = readJson<{ graduation_year?: string; date?: string }>('data/graduates.json');

/** Самая свежая дата раздела — для <lastmod> статических страниц. */
function latest(items: { date?: string }[]): string | undefined {
  const dates = items.map((i) => i.date).filter(Boolean).sort();
  return dates[dates.length - 1];
}

const STATIC: { path: string; priority: number; lastmod?: string }[] = [
  { path: '/', priority: 1.0, lastmod: latest(news) },
  { path: '/news', priority: 0.8, lastmod: latest(news) },
  { path: '/afisha', priority: 0.7, lastmod: latest(afisha) },
  { path: '/achievements', priority: 0.6, lastmod: latest(achievements) },
  { path: '/graduates', priority: 0.5, lastmod: graduates.map((g) => g.date ?? g.graduation_year).filter(Boolean).sort().pop() },
  { path: '/videos', priority: 0.5 },
  { path: '/library', priority: 0.5 },
  { path: '/orchestra', priority: 0.5 },
  { path: '/dai', priority: 0.4 },
];

const urls = [
  ...STATIC.map((s) => ({ loc: SITE + s.path, lastmod: s.lastmod, changefreq: 'weekly', priority: s.priority })),
  ...news.map((n) => ({
    loc: `${SITE}/news/${n.slug}`,
    lastmod: n.date,
    changefreq: 'yearly',
    priority: 0.6,
  })),
];

const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls
    .map(
      (u) =>
        `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}` +
        `<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
    )
    .join('\n') +
  '\n</urlset>\n';

writeFileSync(resolve(pub, 'sitemap.xml'), xml);
console.log(`✅ sitemap.xml: ${urls.length} URL (${STATIC.length} статических + ${news.length} новостей)`);
