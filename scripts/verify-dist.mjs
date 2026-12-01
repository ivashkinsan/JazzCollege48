// Проверка, что dist/ содержит правки из SEO-аудита (артефакты + маркеры в собранном коде).
import fs from 'fs';

const root = fs.readdirSync('dist');
const wanted = ['index.html', 'admin.html', 'robots.txt', 'sitemap.xml', 'og-image.png', '.htaccess', 'manifest.webmanifest', 'sw.js'];
console.log('артефакты:', wanted.map(f => `${f}${fs.existsSync('dist/' + f) ? ' ✅' : ' ❌'}`).join(' '));

const index = fs.readFileSync('dist/index.html', 'utf8');
const lang = index.match(/lang="(.*?)"/)?.[1];
console.log('index.html:', 'preload', index.includes('preload'), '| noscript', index.includes('noscript'), '| lang', lang,
  '| fetchpriority', index.includes('fetchpriority'), '| og-image', index.includes('og-image.png'),
  '| jsonld', index.includes('application/ld+json'), '| canonical', index.includes('rel="canonical"'),
  '| sameAs', index.includes('sameAs'));

const admin = fs.readFileSync('dist/admin.html', 'utf8');
console.log('admin.html: noindex', admin.includes('noindex'));

const assets = fs.readdirSync('dist/assets');
let js = '';
for (const f of assets.filter(f => f.endsWith('.js'))) js += fs.readFileSync('dist/assets/' + f, 'utf8');
const markers = ['Страница не найдена', 'Навигация по сайту', 'Разделы сайта', 'dateTime', 'fetchPriority',
  'Не удалось загрузить видео', 'articleBody', 'BreadcrumbList', 'EducationalOrganization', 'width', 'decoding',
  'listbox', 'aria-selected', 'aria-controls', 'Основная навигация', 'Навигация в подвале'];
console.log('маркеры в JS:', markers.map(m => `${m}=${js.includes(m)}`).join(' '));

const css = assets.filter(f => f.endsWith('.css')).map(f => fs.readFileSync('dist/assets/' + f, 'utf8')).join('');
console.log('css: galleryCaption', css.includes('galleryCaption'), '| cardTitleLink', css.includes('cardTitleLink'),
  '| mobileDropdownMenuOpen', css.includes('mobileDropdownMenuOpen'), '| heroImage', css.includes('heroImage'),
  '| focus-visible', css.includes('focus-visible'), '| drumList', css.includes('drumList'));

const htaccess = fs.readFileSync('dist/.htaccess', 'utf8');
console.log('.htaccess: 301 на HTTPS', htaccess.includes('R=301'), '| /videos2 → /videos', htaccess.includes('^videos2'),
  '| /department → /orchestra', htaccess.includes('^department'), '| X-Robots-Tag', htaccess.includes('X-Robots-Tag'),
  '| mod_expires', htaccess.includes('mod_expires'), '| mod_deflate', htaccess.includes('mod_deflate'));
console.log('assets/.htaccess:', fs.existsSync('dist/assets/.htaccess'));

const sitemap = fs.readFileSync('dist/sitemap.xml', 'utf8');
console.log('sitemap URL:', (sitemap.match(/<loc>/g) || []).length);
console.log('robots:', fs.readFileSync('dist/robots.txt', 'utf8').split('\n').filter(l => l && !l.startsWith('#')).length, 'строк');
