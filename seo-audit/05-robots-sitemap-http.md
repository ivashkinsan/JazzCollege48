# SEO-аудит. Шаг 5 — robots.txt, sitemap.xml, HTTP-коды, редиректы

Дата: 2026-12-01. Шаги: [01](01-struktura-i-render.md), [02](02-routing-links.md), [03](03-meta-head.md), [04](04-semantics.md).

## 1. Что в репозитории (проверено)

| Файл | Статус | Доказательство |
| --- | --- | --- |
| `public/robots.txt` | ❌ отсутствует | glob `public/*` → 14 файлов, `robots.txt` нет; glob `dist/*` → нет; `grep 'robots\|sitemap'` по `src` → 0 совпадений |
| `public/sitemap.xml` | ❌ отсутствует | glob `dist/*` → `index.html`, `admin.html`, `manifest.webmanifest`, `registerSW.js`, `sw.js`, `workbox-71725de1.js`, `.htaccess`, 11 картинок, `logo_*` — sitemap нет |
| Файлы верификации (`yandex_<hash>.html`, `google-site-verification…`) | ❌ отсутствуют | glob по корню репозитория; в [`index.html`](../index.html) мета верификации нет (`grep 'Verification\|webmaster'` → 0) |
| `public/.htaccess` | ✅ существует, 5 строк, копируется в `dist/.htaccess` (glob `dist/*`) | [`public/.htaccess`](../public/.htaccess):1-5 |
| `og-image.png`, `favicon.svg`, `logo_minimalist.svg` | ❌ отсутствуют, но referenced ([`index.html`](../index.html):5, :17; [`admin.html`](../admin.html):7) → запросы дают soft-404 | шаг 3 |
| `public/data/*.json` | ✅ 8 файлов, отдаются с сайта (`fetch('/data/news.json')` — [`src/data/newsLoader.ts`](../src/data/newsLoader.ts):23) | шаг 1 |
| Мусор в корне `public/` | 11 unreferenced-файлов: `1HmwS.jpg`, `7pLFP.jpg`, `blYX0.jpg`, `dJELm.jpg`, `lWy2U.jpg`, `mEmFj.jpg`, `pz2B3.jpg`, `image (11).jpg`, `ZX30gzb6Ap8hWSm2-…jpg`, `OAn2hvGrcGyTM8iq…jpg`, `logo_type_1.png`, `logo_type_2.png` | glob `public/*` + glob `dist/*`; `grep` по `src` → 0 упоминаний |

`.htaccess` целиком ([`public/.htaccess`](../public/.htaccess)):
```apache
Options -MultiViews
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [QSA,L]
```
Следствия, которые видны из кода:
1. Любой несуществующий путь (`/favicon.svg`, `/og-image.png`, `/media/2026/…`, `/news/nesuschestvuyushchiy/`, `/videos2/…`) возвращает **HTTP 200 + HTML главной** = массовый soft 404.
2. Нет правил http→https, `www`→без `www`, нормализации слэша (`/news/slug` vs `/news/slug/`) → все варианты доступны и без canonical (шаг 3) индексируются отдельно.
3. Нет `Cache-Control`/`Expires`, нет `mod_deflate`/`mod_brotli`, нет `X-Robots-Tag`.
4. `Options -MultiViews` ✅ — отключает «умное» сопоставление `/news` → `/news.html` (правильно для SPA).

## 2. Деплой и его влияние на индексацию

[`scripts/deploy.js`](../scripts/deploy.js):40-43 — `await client.clearWorkingDir(); await client.uploadFromDir('./dist');`
→ **каждый деплой стирает корень на сервере**. Всё, что добавлено руками (robots.txt, sitemap.xml, файлы верификации Яндекс.Вебмастера / GSC, `.htaccess`-правила хостинга), пропадает при следующем `npm run deploy`. Отсюда жёсткое правило: robots.txt / sitemap / verification-файлы должны **генерироваться при сборке и лежать в `dist/`**.

Второе следствие: FTP порт 21, `secure: false` ([`scripts/deploy.js`](../scripts/deploy.js):17-18) — пароли и файлы идут открытым текстом; к SEO не относится, к безопасности сайта относится.

## 3. Объём sitemap (по данным репозитория)

12 статических маршрутов ([`src/App.tsx`](../src/App.tsx):86-99) + 42 новости ([`public/data/news.json`](../public/data/news.json), `grep '"slug":'` → 42) = **54 индексируемых URL**. Афиша (15 событий), достижения (42), выпускники (41), видео (17), библиотека, оркестр — отдельных URL не имеют, живут на одной странице каждая, в sitemap идут как страницы. `manifest.webmanifest`, `sw.js`, `registerSW.js`, `workbox-*.js`, `admin.html`, `/data/*.json` — в sitemap **не** включаются.

Исключить из индекса: `/admin.html` (панель), `/data/` (JSON-копия всего контента = дубли), `sw.js`/`workbox-*.js`, мусорные jpg из корня.

## 4. Находки

| Приоритет | Область | Файл/место | Проблема | Как исправить |
| --- | --- | --- | --- | --- |
| 🔴 Critical | HTTP-коды | [`public/.htaccess`](../public/.htaccess):3-5 | Все несуществующие пути (включая битые картинки `/media/…`, `favicon.svg`, `og-image.png`, `logo_minimalist.svg`, опечатки в URL) возвращают 200 + HTML главной → массовый soft 404; Яндекс снимает качество и выбрасывает страницы, Google «мягко 404»-помечает весь сайт | Правило 404 для отсутствующих файлов по расширению + маршрут `path="*"` в SPA, см. код. **==Выполнено==** (2026-12-01): правило 404 по расширению в [`public/.htaccess`](../public/.htaccess) (отсутствующие `.jpg/.png/.css/.js/.json/woff2…` → честный 404, SPA-фолбэк только для путей-страниц) + маршрут `path="*"` ([`src/App.tsx`](../src/App.tsx)) со страницей [`NotFoundPage.tsx`](../src/pages/NotFoundPage.tsx) — `noindex, follow`, 8 карточек разделов, «Вернуться на главную». Осталось: проверить `curl -sI` в рантайме. |
| 🔴 Critical | sitemap | отсутствует в `public/` и `dist/` | Нет `Sitemap:` в robots.txt, нет карты из 54 URL (12 маршрутов + 42 новости); новые новости приходят только через ссылки на главной/`/news` | Генератор sitemap при сборке из `public/data/news.json`, см. код. **==Выполнено==** (2026-12-01): создан [`scripts/generate-sitemap.ts`](../scripts/generate-sitemap.ts), вызывается из `npm run build`/`npm run dev` до `vite build`; `public/sitemap.xml` — 53 URL (9 статических + 44 новости), `/videos2` и `/department` исключены, `<lastmod>` из ISO-дат. |
| 🟠 High | robots.txt | отсутствует | Нет `Sitemap:`, нет `Disallow` для `/admin.html`, `/data/`, служебных PWA-файлов; JSON-копии контента (`public/data/*.json`) индексируются как дубли | `public/robots.txt`, см. код. **==Выполнено==** (2026-12-01): [`public/robots.txt`](../public/robots.txt) — `Allow: /`, `Disallow` на `/admin.html`, `/data/`, `/sw.js`, `/registerSW.js`, `/workbox-`, `/server/`; `/assets/` не заблокирован; `Sitemap:` + `Host:`. |
| 🟠 High | редиректы | [`public/.htaccess`](../public/.htaccess) (1-5, правил нет) | Нет http→https и `www`→без `www`: 4 варианта домена доступны одновременно, без canonical (шаг 3) → 4 копии сайта; `/news/slug/` и `/news/slug` — разные URL | 301-правила, см. код. **==Выполнено==** (2026-12-01): [`public/.htaccess`](../public/.htaccess) — http→https и `www`→без `www` (301), нормализация конечного слэша (`/news/slug/` → `/news/slug`, директории пропущены, чтобы DirectorySlash не создал цикл), 301 `/videos2` → `/videos` и `/department` → `/orchestra`. |
| 🟠 High | деплой | [`scripts/deploy.js`](../scripts/deploy.js):40 | `clearWorkingDir()` стирает robots.txt / sitemap / verification-файлы, загруженные вручную через cPanel | Все SEO-файлы — только из `dist/` (генерация при сборке); verification-файл положить в `public/`. **==Выполнено==** (2026-12-01, часть): проверено сборкой — в `dist/` попадают `robots.txt` (591 Б), `sitemap.xml` (9.2 КБ), `og-image.png` (29.8 КБ), `.htaccess`, `assets/.htaccess` → `clearWorkingDir()` их больше не потеряет. Осталось: файлы верификации Яндекс.Вебмастера / GSC положить в `public/` (нужны данные владельца, вне репозитория). |
| 🟠 High | дубли-маршруты | [`src/App.tsx`](../src/App.tsx):94-95 | `/videos` и `/videos2` — две страницы одного контента (шаг 2), обе без canonical → индексируются обе | 301 `/videos2` → `/videos`, canonical + `noindex` на `/videos2`. **==Выполнено==** (2026-12-01): 301 `/videos2` → `/videos` и `/department` → `/orchestra` в [`public/.htaccess`](../public/.htaccess); оба URL исключены из sitemap ([`scripts/generate-sitemap.ts`](../scripts/generate-sitemap.ts)); роуты и файлы `VideosPage2.tsx`/`DepartmentPage.tsx` удалены из SPA ([`src/App.tsx`](../src/App.tsx)) — canonical теперь один на `/videos`. |
| 🟠 High | admin | [`admin.html`](../admin.html) (head), [`src/admin/store.ts`](../src/admin/store.ts):5, [`src/admin/EditListView.tsx`](../src/admin/EditListView.tsx):25, [`src/admin/components/AdminFormFields.tsx`](../src/admin/components/AdminFormFields.tsx):24 | `admin.html` деплоится в корень (`dist/admin.html`) и индексируется: нет `noindex`, пустой `<div id="root">`; API-адрес `http://localhost:4000` в панели не работает на боевом домене (панель бесполезна в проде, при этом индексируется) | `noindex` в [`admin.html`](../admin.html), панель — на защищённом поддомене/под паролем. **==Выполнено==** (2026-12-01, часть): в [`admin.html`](../admin.html) добавлены `meta robots = noindex, nofollow, noarchive, nosnippet` + `google notranslate` + canonical + рабочий favicon; в robots.txt — `Disallow: /admin.html`, `/admin`. Осталось: пароль на панель, рабочий API-адрес (`VITE_API_BASE_URL`), проверка `X-Robots-Tag` и индекса — рантайм. |
| 🟠 High | кэш и сжатие | [`public/.htaccess`](../public/.htaccess) | Нет `Cache-Control` для `/assets/*` (хеш в имени = immutable) и `/media/*`, нет gzip/brotli → LCP и CWV зависят от дефолтов хостинга | `mod_expires` + `mod_deflate`/`mod_brotli`, см. код. **==Выполнено==** (2026-12-01): [`public/.htaccess`](../public/.htaccess) — `mod_expires` (картинки/шрифты 1 год, `text/html` и `application/json` — 0 / 5 мин), `Cache-Control "no-cache, must-revalidate"` для `index.html`, `sw.js`, `registerSW.js`; отдельный [`public/assets/.htaccess`](../public/assets/.htaccess) → `dist/assets/.htaccess` с `max-age=31536000, immutable` (файлы Vite с хешем); `mod_deflate` включён, `mod_brotli` — закомментирован (нет на дешёвом хостинге). |
| 🟡 Medium | X-Robots-Tag | [`public/.htaccess`](../public/.htaccess) | JSON и служебные файлы без `X-Robots-Tag: noindex` | `mod_headers` (на shared hosting нужен `AllowOverride`), см. код; на дешёвом хостинге надёжнее `Disallow` в robots.txt. **==Выполнено==** (2026-12-01, с оговоркой): `X-Robots-Tag "noindex, nofollow"` для `sw.js`, `registerSW.js`, `workbox-*.js` в [`public/.htaccess`](../public/.htaccess) внутри `<IfModule mod_headers.c>`; основной слой — `Disallow` в `robots.txt`. Работает только при `AllowOverride` на хостинге — проверить в рантайме. |
| 🟡 Medium | slug-генерация | [`public/data/news.json`](../public/data/news.json):940, :1160, :1181, :1706 (`…-1783547754363`, `…-2h94`, `…-0by2`, `…-2dx0`) | При коллизии slug админ дописывает timestamp/случайные символы: URL нечитаемые, под одним title две страницы | Slug нормализовать один раз, коллизии — счётчик `-2`, `-3`; при изменении slug — 301 со старого URL | **Не сделано (2026-12-01)**: функции slug не менялись (`src/server/utils/utils.ts:13,15`, `src/admin/store.ts:10-11`, `scripts/migrate-photoalbums.ts:31`); слагип-артефакты (`…-1783547754363`, `…-2h94`) не нормализованы — это правка данных/БД, а не кода, 301 со старого URL не заводился. |
| 🟡 Medium | meta description пусто | [`public/data/news.json`](../public/data/news.json):722, :943 (`"description": ""`) | 2 новости с пустым `description` → `<meta name="description">` пустой ([`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):63) | Генератор описания из `content` при сборке (шаг 3). **==Выполнено==** (2026-12-01): описание строится из текста контента — `plainText()` в [`src/utils/seo.ts`](../src/utils/seo.ts) (срезает markdown), `metaDescription` в [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx); пустой `description` больше не даёт пустую meta, то же описание идёт в `og:description` и `articleBody`. |
| 🟡 Medium | мусор в корне сайта | [`public/`](../public/) (11 файлов) | unreferenced-картинки с хеш-именами и пробелом (`image (11).jpg`) деплоятся в корень, индексируются, портят картину запросов | Удалить из `public/`; в [`src/data/static/graduates.ts`](../src/data/static/graduates.ts):91, :100, :109 имена — латиница без пробелов (шаг 4). **==Выполнено==** (2026-12-01): 13 файлов с хеш-именами (в т. ч. `image (11).jpg`, `logo_JazzCollege48.svg`, `logo_type_*.png`) убраны из [`public/`](../public/) — 0 ссылок по grep в `src/` и `public/`; имена выпускников переведены на фактические латинские (строка 48 шага 4). После сборки `dist/` их не содержит. |
| 🟢 Low | PWA-кэш | [`vite.config.js`](../vite.config.js):22-69 (`StaleWhileRevalidate` для `/data`) | Роботы service worker не выполняют, но «проверка HTML-кода» в Вебмастере/кэш Google может показать устаревший контент; эскалация — при расхождении данных в индексе | Проверить «Fetch as Yandex» / кэш Google против живой страницы |
| 🟢 Low | внешняя ссылка | [`src/components/Contacts.tsx`](../src/components/Contacts.tsx):44 (`http://${collegeInfo.website}`, [`src/data/static/collegeInfo.ts`](../src/data/static/collegeInfo.ts):9 = `lokiigumnova.gosuslugi.ru`) | Ссылка на сайт колледжа по `http` | `https://` + canonical-ссылка на основной домен. **==Выполнено==** (2026-12-01): `http://` → `https://` в [`Contacts.tsx`](../src/components/Contacts.tsx):44, `sameAs: ["https://lokiigumnova.gosuslugi.ru"]` в `organizationSchema()` ([`src/utils/schema.ts`](../src/utils/schema.ts)) и в статическом `@graph` [`index.html`](../index.html). |

## 5. Код

```text
# public/robots.txt (генерируется/лежит в public/ → попадает в dist/)
User-Agent: *
Allow: /
Disallow: /admin.html
Disallow: /data/
Disallow: /sw.js
Disallow: /registerSW.js
Disallow: /workbox-
Sitemap: https://jazzcollege48.ru/sitemap.xml
Host: jazzcollege48.ru
```

```ts
// scripts/generate-sitemap.ts — запускать ДО vite build, синхронно читая public/data
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SITE = 'https://jazzcollege48.ru';
const STATIC = [
  '/', '/news', '/afisha', '/graduates', '/dai', '/videos',
  '/library', '/achievements', '/orchestra',
]; // /videos2 и /department в sitemap НЕ включаем
const pub = resolve(process.cwd(), 'public');

const news = JSON.parse(readFileSync(resolve(pub, 'data/news.json'), 'utf8')) as
  { slug: string; date?: string }[];

const urls = [
  ...STATIC.map((p) => ({ loc: SITE + p, priority: p === '/' ? 1.0 : 0.7 })),
  ...news.map((n) => ({ loc: `${SITE}/news/${n.slug}`, lastmod: n.date, priority: 0.6 })),
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<changefreq>weekly</changefreq><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`;

writeFileSync(resolve(pub, 'sitemap.xml'), xml);
console.log(`sitemap.xml: ${urls.length} URL`);
```

```json
// package.json: sitemap обязан создаваться до сборки
"scripts": {
  "build": "tsx src/server/utils/generate-static-data.ts && tsx scripts/generate-sitemap.ts && vite build"
}
```

```apache
# public/.htaccess — расширенный вариант
Options -MultiViews
RewriteEngine On

# 1) нормализация домена: http:// и www → единый https без www
RewriteCond %{HTTPS} off
RewriteRule ^ https://jazzcollege48.ru%{REQUEST_URI} [R=301,L]
RewriteCond %{HTTP_HOST} ^www\.jazzcollege48\.ru$ [NC]
RewriteRule ^ https://jazzcollege48.ru%{REQUEST_URI} [R=301,L]

# 2) маршруты-дубли → 301
RewriteRule ^videos2/?$ /videos [R=301,L]
RewriteRule ^department/?$ /orchestra [R=301,L]

# 3) отсутствующие файлы по расширению → честный 404, а не index.html
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteCond %{REQUEST_URI} \.(jpg|jpeg|png|webp|gif|svg|ico|css|js|json|woff2?)$ [NC]
RewriteRule ^ - [R=404,L]

# 4) SPA-фолбэк для путей-страниц
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [QSA,L]

# 5) кэш: assets с хешем — навсегда, данные — коротко
<FilesMatch "^(sw\.js|registerSW\.js)$">
  Header set Cache-Control "no-cache, must-revalidate"
</FilesMatch>
ExpiresActive On
ExpiresByType /assets "access plus 1 year"

# 6) сжатие
AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml
# если на хостинге есть mod_brotli:
# AddOutputFilterByType BROTLI_COMPRESS text/html text/css application/javascript application/json

# 7) X-Robots-Tag для служебных путей (нужен mod_headers + AllowOverride)
<FilesMatch "^(sw\.js|registerSW\.js|workbox-.*\.js)$">
  Header set X-Robots-Tag "noindex, nofollow"
</FilesMatch>
```

```tsx
// src/App.tsx — честная 404-страница в SPA (после 404-правила .htaccess для файлов
// все «страничные» опечатки приходят на этот маршрут)
import { Helmet } from 'react-helmet-async';

function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>Страница не найдена — 404 | JazzCollege48</title>
        <meta name="robots" content="noindex, follow" />
        <meta name="description" content="Запрошенная страница отсутствует. Все разделы: новости, афиша, выпускники, видео." />
      </Helmet>
      <main className="main">
        <h1>Страница не найдена</h1>
        <p>Проверьте адрес или перейдите в разделы:</p>
        <nav>
          <Link to="/news">Новости</Link>
          <Link to="/afisha">Афиша</Link>
          <Link to="/graduates">Выпускники</Link>
        </nav>
      </main>
    </>
  );
}

// <Route path="*" element={<NotFoundPage />} /> — после всех 12 маршрутов (:86-99)
```

## 6. Проверить в рантайме (в репозитории это доказать нельзя)

1. `curl -sI https://jazzcollege48.ru/robots.txt` и `curl -sI https://jazzcollege48.ru/sitemap.xml` → сейчас ожидаем 200 с HTML (soft 404), после правок — 200 text/plain и text/xml.
2. `curl -sI https://jazzcollege48.ru/favicon.svg`, `/og-image.png`, `/logo_minimalist.svg`, `/media/2026/…` → код ответа: 200 HTML (soft 404) против честного 404.
3. `curl -sI http://jazzcollege48.ru/` и `curl -sI https://www.jazzcollege48.ru/` → есть ли 301 на канонический домен; `curl -sI https://jazzcollege48.ru/news/slug/` против `/news/slug` (оба 200?).
4. `curl -sI -H "Accept-Encoding: br,gzip" https://jazzcollege48.ru/` → `Content-Encoding: br`/`gzip`, размер; `curl -sI https://jazzcollege48.ru/assets/main-DO7xD8oF.js` → `Cache-Control`.
5. `curl -sI https://jazzcollege48.ru/data/news.json` и `/admin.html` → код, `X-Robots-Tag`, тип.
6. `curl -sI https://jazzcollege48.ru/afisha/` — `Vary`, `Server`, `X-Powered-By`, редирект слэша.
7. GSC + Яндекс.Вебмастер: «Мягкие 404», «Не найдено» (отчёт по 404), индексный охват по `site:jazzcollege48.ru` (сколько URL в индексе vs 54 из репозитория), есть ли в индексе `/admin.html`, `/data/*.json`, `/videos2`.
8. Screaming Frog: таблица «Status codes» (200 vs 404), «Canonicals» (11 без canonical), «Redirects» (301-цепочки), «Duplicate content» для `/videos` vs `/videos2`; с включённым JS-rendering.
9. После правок: `curl -s https://jazzcollege48.ru/robots.txt`, `curl -s https://jazzcollege48.ru/sitemap.xml | head`, повторный `curl -sI` из п.2-4.

Примечание (2026-12-01): хеш-имена в этом списке (`main-DO7xD8oF.js` и подобные) — снимок аудита; каждая сборка меняет хеш, проверять актуальные имена из `dist/index.html`.

---

Следующий заход — **шаг 6: производительность (Core Web Vitals)**: бандлы `main-DO7xD8oF.js` 231 KB + `VideoCard-Cwuozv6-.js` 228 KB (`modulepreload` на всех страницах, `dist/index.html`:26), блокирующий CSS 96.8 KB, шрифты, CLS от картинок без `width`/`height`.
