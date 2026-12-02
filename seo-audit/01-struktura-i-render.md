# SEO-аудит. Шаг 1 — структура проекта, стек, рендеринг

Дата: 2026-12-01. Аудит идёт по файлам; всё, что нельзя увидеть в коде, помечено «runtime-проверка».

## 1. Что за проект (факты из кода)

| Параметр | Значение | Источник |
| --- | --- | --- |
| Сборщик | Vite 8, `base: "/"` | `package.json:65`, [`vite.config.js`](../vite.config.js):14 |
| Фреймворк | React 19 + TypeScript | [`package.json`](../package.json):33-34 |
| Роутинг | `react-router-dom` 7, `BrowserRouter` + `basename={BASE_URL}` | [`src/App.tsx`](../src/App.tsx):81 |
| Стиль | CSS Modules (`scopeBehaviour: local`, camelCaseOnly) | `vite.config.js:91-97` |
| Стейт | Zustand 5 + `react-helmet-async` 3 | `package.json`:35, 40 |
| PWA | `vite-plugin-pwa` (autoUpdate, workbox, precache html/css/js, кэш `/data`) | `vite.config.js:22-69` |
| Оптимизация картинок | `vite-plugin-image-optimizer` (jpg/png q75) | `vite.config.js:70-80` |
| Бэкенд/контент | NestJS 10 + SQLite (`better-sqlite3`), админка | `package.json`:27-31, 14 |
| Контент для фронта | Статические JSON, генерируемые из БД **при сборке**: `src/server/utils/generate-static-data.ts` → `public/data/*.json` (8 файлов: news, afisha, achievements, videos, graduates, library, orchestra, photoalbums) | `generate-static-data.ts:11-22`, `public/data/` |
| Деплой | FTP на shared-hosting (Apache, судя по `.htaccess`), очистка папки + загрузка `dist/` | [`scripts/deploy.js`](../scripts/deploy.js):40-43 |
| Две точки входа | `index.html` (сайт) и `admin.html` (админка) | `vite.config.js:99-104` |

Размер сборки (факт, `dist/assets/`):

- `main-DO7xD8oF.js` — **231,2 КБ** (весь сайт, все 12 роутов, без код-сплита)
- `VideoCard-Cwuozv6-.js` — **228,2 КБ**, грузится через `modulepreload` на **каждой** странице (`dist/index.html:26`)
- `main-BTLdfYC0.css` — 96,8 КБ
- `admin-BNNkFipJ.js` — 27,2 КБ, `admin--VqMc4Gu.css` — 15,3 КБ

## 2. Ключевой вывод: чистый CSR, пустой initial HTML

`dist/index.html:31` — тело страницы при первом ответе сервера:

```html
<body>
  <div id="root"></div>
</body>
```

Ни заголовков, ни текста, ни карточек. Всё содержимое появляется после загрузки JS и `fetch()` к JSON:

- [`src/data/newsLoader.ts`:23](../src/data/newsLoader.ts) — `fetch('/data/news.json')`
- [`src/data/videosLoader.ts`:19](../src/data/videosLoader.ts) — `fetch('/data/videos.json')`
- [`src/App.tsx`:46-58](../src/App.tsx) — `loadNews()/loadAchievements()/loadGraduates()` в `useEffect`, до этого секции пустые (`newsData`, `achievementsData`, `graduatesData` = `[]`)

`noscript`-фолбэка нет. Prerender/SSG/SSG-снапшота нет (`grep` по `lazy(`/`import(` — только упоминание в `src/Docs/04-architecture.md:200`, в коде не реализовано). **==Выполнено==** (2026-12-01, часть): `noscript`-фолбэк есть — [`index.html`](../index.html):72-84 со ссылками на `/news`, `/afisha`, `/graduates`, `/achievements`, `/videos`, `/library`, `/orchestra`, `/dai`, `#contacts`. Prerender/SSG по-прежнему нет (строка 52 этого отчёта).

**Оценка риска:** Google (2-й волной, рендерит JS) проиндексирует, но с задержкой и с потерей контента при лимите рендер-бюджета. Yandex чувствителен к CSR — для Яндекса этот сайт сейчас близок к «пустому». Ключевое обстоятельство, которое делает фикс дешёвым: контент **полностью статичен на момент сборки** (генерится из SQLite в `public/data/`), значит SSG-праймер-рендер даёт полноценный HTML без сервера рендеринга. Миграция на Next.js **не обоснована** — текущий стек (Vite + react-router) позволяет снять проблему через prerender/SNG.

## 3. Находки этого шага

| Приоритет | Область | Файл/место | Проблема | Как исправить |
| --- | --- | --- | --- | --- |
| 🔴 Critical | Индексация (Yandex) | [`dist/index.html`](../dist/index.html):31, [`src/data/newsLoader.ts`](../src/data/newsLoader.ts):23 | Initial HTML пуст: `<div id="root">`, контент только после JS + fetch | Prerender для всех 12 роутов: `vite-plugin-prerender`/`vite-ssg`/`react-snap`. Данные уже есть в `public/data/*.json` на момент сборки → рендерим карточки новостей/афиши/преподавателей прямо в `index.html` каждой страницы. Плюс `<noscript>`-заглука со списком ссылок | **==Выполнено==** (2026-12-01, часть): `<noscript>` со ссылками на 8 разделов лежит в [`index.html`](../index.html):72-84; статические `title`/description/canonical/OG/JSON-LD (`EducationalOrganization` + `WebSite`) — в `index.html`, `noindex` на `admin.html` и `/dai`. **Не сделано**: пререндер 12 роутов — `dist/index.html` по-прежнему `<div id="root">` (проверено `scripts/verify-dist.mjs`). Данные доступны синхронно при сборке (`public/data/*.json` генерируются до `vite build`), задача требует скрипта рендера через `react-dom/server` + согласования с `BrowserRouter`/`fetch` и PWA-precache. |
| 🔴 Critical | Технические файлы | `public/` (файлов нет) | Нет `robots.txt`, нет `sitemap.xml`; нет файлов верификации GSC/Вебмастера (`yandex*.html`, `google*.html`) | Положить `public/robots.txt` (Allow all + `Sitemap: https://jazzcollege48.ru/sitemap.xml`, не блокировать `/assets/`). Генерировать `sitemap.xml` тем же скриптом `generate-static-data.ts` — URL известны: 12 роутов + все `/news/:slug` из БД. **==Выполнено==** (2026-12-01, robots.txt + sitemap.xml — см. шаг 5). Файлы верификации — задача владельца домена (runtime). |
| 🔴 Critical | Soft 404 | [`public/.htaccess`](../public/.htaccess):3-5, [`src/App.tsx`](../src/App.tsx):86-99 | Любой несуществующий путь (например `/news/net-takoy-slugs`) получает HTTP **200** + тот же пустой `index.html`; в `Routes` нет catch-all. Google/Yandex такие страницы помечает soft-404 и вычёркивает из индекса | 1) В `.htaccess` ограничить фолбэк известными префиксами и отдавать реальный 404; 2) `Route path="*"` со страницей 404; 3) при SSG-праймере несуществующий slug естественно становится 404 (файла нет) — это самый чистый путь на shared-hosting | **==Выполнено==** (2026-12-01, часть): catch-all добавлен — `Route path="*"` ведёт на новую [`src/pages/NotFoundPage.tsx`](../src/pages/NotFoundPage.tsx) (заголовок «Страница не найдена», `noindex, follow`, 8 карточек разделов); в [`public/.htaccess`](../public/.htaccess) для отсутствующих файлов с известными расширениями (`jpg|jpeg|png|webp|gif|svg|ico|css|js|json|woff2?|ttf|otf`) отдаётся честный 404. Осталось: фолбэк SPA не ограничен известными префиксами (любой неизвестный путь = 200 + 404-страница), полный 404 для несуществующего slug появится при пререндере (`dist/news/<slug>.html`). |
| 🔴 Critical | Open Graph | [`index.html`](../index.html):17, 24; [`src/pages/NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):57 | Все ссылки ссылаются на `https://jazzcollege48.ru/og-image.png`, файла нет в `public/` → 404, шеры без картинки. `/favicon.svg` (index.html:5) тоже отсутствует в репозитории | Положить в `public/` `og-image.png` (1200×630) и `favicon.svg`; `logo_minimalist.svg` из `admin.html:5` — тоже отсутствует. Проверить в рантайме: `curl -I` этих URL | **==Выполнено==** (2026-12-01, часть): `public/og-image.png` (1200×630, ~30 KB) генерируется при сборке скриптом [`scripts/generate-og-image.ts`](../scripts/generate-og-image.ts) — лежит в `dist/`; favicon и apple-touch-icon ведут на существующие файлы `Logo/jazzcollege48_icon_192x192.png`, `theme-color` добавлен; отсутствующие `favicon.svg`/`logo_minimalist.svg` из head убраны. Дефект: у og-image по краям чёрные полосы (letterbox логотипа на тёмном фоне) — править alpha-каналом. Проверить `curl -I` на боевом хосте. |
| 🟠 High | robots meta | [`admin.html`](../admin.html):1-13 | Админ-панель (`admin.html`, отдельная точка входа) без `noindex` — индексируется, в том числе формы и список контента | `<meta name="robots" content="noindex,nofollow" max-snippet:-1,max-image-preview:large,notranslate">` в `admin.html` + `X-Robots-Tag` на сервере. Закрыть доступ паролем. Отдельно проверить, лежат ли креды в репозитории: `.env` с FTP (runtime) | **==Выполнено==** (2026-12-01, часть): [`admin.html`](../admin.html) получил `noindex, nofollow, noarchive, nosnippet` + `notranslate`, каноник и заголовок; путь закрыт в [`public/robots.txt`](../public/robots.txt) (`/admin.html`, `/admin`), `X-Robots-Tag` для service-worker-файлов в `.htaccess`. **Не сделано**: пароль на админ-панели (клиентская страница без аутентификации, API-базa `http://localhost:4000` на проде мёртвая — см. `08` §4); `.env` с FTP-кредами не трогали (runtime, в индекс не попадает). |
| 🟠 High | Кэш/сжатие | [`public/.htaccess`](../public/.htaccess) (5 строк, только rewrite) | Нет `Cache-Control`/`Expires` для хэшированных `/assets/*` (immutable), нет `gzip`/`brotli`, нет редиректа `http→https` и www/non-www | Добавить `mod_expires` + `mod_deflate`/`brotli` в `.htaccess`; редиректы — на уровне хостинга (runtime-проверка) | **==Выполнено==** (2026-12-01): [`public/.htaccess`](../public/.htaccess) переписан — редирект на `https://jazzcollege48.ru` + non-www, снятие хвостового слэша, 301 `/videos2 → /videos` и `/department → /orchestra`, `mod_expires` (картинки/шрифты 1 год, html 0, json 5 мин), `mod_deflate` (html/css/js/json/svg/xml) + комментарий под `mod_brotli`, no-cache для `sw.js`/`registerSW.js`/`index.html`. Отдельный [`public/assets/.htaccess`](../public/assets/.htaccess) — `Cache-Control "public, max-age=31536000, immutable"` для хэшированных чанков (в корневом `<FilesMatch>` basename не содержит хеш). Всё в `<IfModule>`; эффективность зависит от `AllowOverride` хостинга (runtime). |
| 🟡 Medium | Код-сплиттинг | [`src/App.tsx`](../src/App.tsx):19-29 | 12 страниц импортируются статически → один chunk 231 КБ; `modulepreload` чанка `VideoCard` (228 КБ) на всех страницах, включая главную | `React.lazy()` + `Suspense` для тяжёлых страниц (`/videos`, `/library`, `/achievements`), убрать лишний preload; проверить, что в чанке `VideoCard` (228 КБ) — `grep` содержимого чанка, вероятно там React-runtime | **Не сделано (2026-12-01)**: `React.lazy()` + `Suspense` не подключены, все 12 роутов eager, `modulepreload` чанка `VideoCard` остаётся на всех страницах (готовый код — [`06-performance.md`](06-performance.md)). Сделано смежное: удалены страницы-дубли `/videos2`, `/department` и мёртвые `PhotosPage.tsx`, `PreviewCard.tsx` (+ их CSS), что сокращает бандл. Осталось: ленивая загрузка тяжёлых роутов + проверка, что Яндекс видит контент. |
| 🟡 Medium | Критичный CSS / шрифты | `dist/index.html`:28 | 96,8 КБ CSS блокирует первый рендер; нет `preload` шрифтов, нет `font-display: swap` в явном виде | Inline критичного CSS для above-the-fold (Hero), `preload` woff2, `font-display: swap`, `media=print`-приём для некритичного CSS | **==Выполнено==** (2026-12-01, часть): `<link rel="preload" as="image" href="/foto/Full.png" fetchpriority="high">` для LCP-картинки hero ([`index.html`](../index.html):12-13) + hero как `<img>` с `fetchPriority` (шаг 6). **Не сделано**: инлайн критичного CSS, `preload` woff2 и `font-display: swap` не нужны — web-шрифтов нет, системный стек ([`08`](08-css-modules-zustand.md) §2 строка 42). Осталось: инлайн CSS-переменных + hero-правил, `media="print"` для остального CSS (96.8 KB). |
| 🟢 Low | PWA/кэш | `vite.config.js:25-27` | `globPatterns` включает `html` → Googlebot может получить кэшированный shell; `registerSW` инъецируется в head | Оставить; при SSG-праймере убедиться, что праймеренный HTML и есть precache-файл. **Оставлено как есть (2026-12-01)**: `globPatterns` с `html` и `registerType: autoUpdate` сохранены — при пререндере precache-файл и есть пререндеренный HTML. Механика (precache-ресурсы, `X-Robots-Tag` на `sw.js`/`registerSW.js`/`workbox-*.js`, no-cache на `index.html`) прописана в [`public/.htaccess`](../public/.htaccess). Проверка: после деплоя у повторного посетителя `/data/news.json` из `api-cache` (soft-404 не закрепляется) — runtime. |

## 4. Что уже хорошо (не трогать)

- `<html lang="ru">` — [`index.html`:2](../index.html). Hreflang не нужен: сайт одноязычный.
- Базовые OG/Twitter-теги в `index.html`:12-24; `og:url`/`og:image` — абсолютные.
- `HelmetProvider` подключён ([`src/main.tsx`:6-12](../src/main.tsx)), 7 страниц обновляют `title`/`description` при навигации; на `/news/:slug` есть `canonical` + полный OG ([`src/pages/NewsDetailPage.tsx`:61-79](../src/pages/NewsDetailPage.tsx)).
- `<main>` есть в layout ([`src/App.tsx`:85](../src/App.tsx)), `base`/`basename` согласованы, роутер использует History API (pushState) — URL индексируемы.
- Контент генерируется при сборке → SSG-праймер возможен без бэкенда рендеринга.

## 5. Что проверять в рантайме (не видно из кода)

1. `curl -s https://jazzcollege48.ru/ | grep -c '<div'` — убедиться, что body пуст (подтверждение шага 1).
2. `curl -I https://jazzcollege48.ru/nonexistent-slug` — код ответа (ожидаем 200 = soft 404).
3. `curl -I https://jazzcollege48.ru/robots.txt`, `/sitemap.xml`, `/og-image.png`, `/favicon.svg` — ожидаем 404.
4. `curl -sI -H 'Accept-Encoding: br,gzip'` — есть ли Brotli/Gzip, `Cache-Control` на `/assets/*`.
5. Lighthouse (мобильный) — LCP/CLS/TTI; Screaming Frog — код 200 на 404-подобых URL и дубли `/videos` vs `/videos2`.
6. Google Search Console + Яндекс.Вебмастер: сколько страниц проиндексировано, есть ли «Soft 404» и «Мир не найден», подтверждение ownership.
7. Проверить `.env` с FTP-кредами (не коммитить в публичный репозиторий).

---

Следующий шаг (по расписанию, через 20 мин): **шаг 2 — роутинг и ссылочная структура** (`Header`/`Footer`: `<a href>` vs `onClick`, `/videos` vs `/videos2`, хлебные крошки, пагинация, якорные ссылки Hero/`ScrollToHash`).
