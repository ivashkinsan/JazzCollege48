# Шаг 6. Производительность и Core Web Vitals

Все цифры — реальные замеры файлов из `dist/` (готовая сборка, которая деплоится по FTP) и из `public/`. Никаких «примерных» значений: где нужно измерить в браузере, это отдельный список в конце.

## 1. Что реально весит сайт (замеры)

| Файл | Raw | Gzip | Как подключается |
|---|---|---|---|
| `dist/index.html` | 2.2 KB | 0.8 KB | HTML каждой страницы |
| `assets/main-DO7xD8oF.js` | **231.2 KB** | 65.3 KB | `dist/index.html`:25 — `type="module"` |
| `assets/VideoCard-Cwuozv6-.js` | **228.2 KB** | 72.4 KB | `dist/index.html`:26 и `dist/admin.html`:9 — `modulepreload` (общий vendor-чанк React+router+zustand+react-markdown) |
| `assets/main-BTLdfYC0.css` | **96.8 KB** | 14.1 KB | `dist/index.html`:28 — **блокирующий** `<link>` |
| `assets/VideoCard-br9j7sEj.css` | 1.5 KB | — | `dist/index.html`:27 — **блокирующий** `<link>` |
| `assets/admin-BNNkFipJ.js` | 27.2 KB | 6.8 KB | `dist/admin.html`:8 |
| `assets/admin--VqMc4Gu.css` | 15.3 KB | — | `dist/admin.html`:11 |
| `data/news.json` | 150.6 KB | 16.7 KB | `src/data/newsLoader.ts`:23 (`fetch`) |

Итого на **каждом** маршруте: 459.4 KB JS raw / 137.7 KB gzip + 98.3 KB CSS raw, из них CSS полностью блокирует первый рендер.

Группы картинок (`public/` → `dist/`, `ViteImageOptimizer` q75 из `vite.config.js`:70-80):

| Папка | `public/` | `dist/` | Файлов |
|---|---|---|---|
| `media/` (галереи новостей) | 401.2 MB | **100.9 MB** | 437 |
| `Diploms/` (сканы дипломов) | 62.8 MB | **38.7 MB** | 53 |
| `vipuskniki/` (фото выпускников) | 41.8 MB | 9.6 MB | 40 |
| `instruments/` (PNG инструментов) | 24.4 MB | 6.2 MB | 13 |
| `foto/` (фото преподавателей + hero) | 14.8 MB | 3.36 MB | 14 |
| `Logo/` | — | 556.3 KB | 5 |
| **`dist/` целиком** | — | **168.1 MB** | деплоится полностью (`scripts/deploy.js`:43 `uploadFromDir('./dist')`) |

Ключевые файлы:
- `public/foto/Full.png` **1853.1 KB** → `dist/foto/Full.png` **517.2 KB** — фон hero (`src/components/Hero.tsx`:9, `Hero.module.css`:9-11 `background-size: cover`).
- `dist/logo_JazzCollege48.svg` — **1504.1 KB** (1.5 MB вектор, лежит в корне сайта и **прекешируется** SW).
- 13 PNG инструментов: в `public` по 1.7–2.1 MB каждый (`tenor-sax.png` 2130.4 KB, `baritone-sax.png` 1983 KB…), в `dist` — 6.2 MB на 13 файлов.
- Из них **5 файлов не используются**: записи закомментированы в `src/data/static/estradaDepartment.ts:58,61,64,67,69` (synthesizer, double-bass, baritone-sax, bass-trombone, percussion) — на `Specialties.tsx:58` (`department.instruments.map`) рендерится **8 карточек**, а не 13. Эти 5 PNG лежат в `public` (9.2 MB) и деплоятся в `dist` (**2.4 MB** посчитано локально: `Get-ChildItem dist\instruments` по этим 5 именам) → удалить из `public/instruments`.
- `src/data/static/daiPrograms.ts` — **мёртвые данные**: 6 программ; экспортируется в `src/data/static/index.ts:8`, но ни один компонент его не импортирует (`grep 'daiPrograms'` по `src` → только сам файл + `index.ts` + `src/Docs/`); `/dai` — заглушка (`src/pages/DaiPage.tsx` импортирует только `styles`, `Link`, `Helmet`). Пути файлов битые: `asset("/foto/dai/…")` в `daiPrograms.ts:12,21,30,39,48,57` — при этом **`public/foto/dai` содержит 0 файлов** (`Get-ChildItem public\foto\dai -File -Recurse` → 0). Сегодня запросов нет (данные не рендерятся), но при реализации `/dai` все 6 изображений дадут 404 → завести превью и WebP до запуска страницы.
- Сканы дипломов в `dist` по 2.0–2.2 MB (`2012-04_Jazz_Step_Katruk.jpg` 2249.8 KB, `2015-04_Avraimov_SOCHI.JPG` 2223.7 KB) — оптимизатор сжал `Diploms` лишь в 1.6 раза, фото в 4 раза.
- Самая тяжёлая галерея: `dist/media/2026/2026-06-12-my-vernulis-i-do-sikh-por-pod-vpechatleniem-ot-moscow-jazz-festival-2026` — **26.26 MB / 82 файла**.
- WebP/AVIF: в `dist` **2 файла** (`Veselova.webp` 23.3 KB, `band_photo.webp` 0.1 KB) против **551 jpg** и **23 png**.

## 2. LCP: главная страница

- Фон hero задан CSS-`backgroundImage` (`Hero.tsx`:9), значит LCP-элементом становится **текст** (`Hero.module.css`:49-75, `heroTitle` h1), а картинка hero — это «незаиндексированный» запрос, который:
  - начинается **после** выполнения JS (инлайн-стиль ставится React'ом при монтировании), то есть после `main-DO7xD8oF.js` (231.2 KB) и `VideoCard-Cwuozv6-.js` (228.2 KB, `modulepreload`);
  - не имеет `<link rel="preload">` (в `dist/index.html`:25-28 preload отсутствует) и не имеет `fetchpriority="high"`;
  - не имеет `alt` и не учитывается Яндекс.Картинками (шаг 4).
- Раздел hero — `min-height: 100vh; min-height: 100dvh` (`Hero.module.css`:3-4) ✅ высота зарезервирована, текст не «прыгает».
- Шрифтов нет: `global.css`:19-20 — системный стек `-apple-system, Segoe UI, Roboto…`, `@font-face` в репозитории отсутствует (grep `@font-face|fonts.googleapis|woff` → 0 в коде, в `dist` 0 woff2) ✅ → нет CLS от шрифтов, нет FOUT, нет запросов к Google Fonts, не нужен `font-display: swap`. Это сильная сторона сайта.

## 3. CLS

- Правило `img { max-width: 100%; height: auto; display: block }` (`global.css`:159-163) ✅ — картинка не вылезает за контейнер, `display:block` убирает «лишнюю» строку под img.
- `width`/`height` есть только на 3 изображениях: `Header.tsx`:202 (52), `Footer.tsx`:38 (50), `About.tsx`:52-58 (120×120). Остальные ~20 контентных картинок — без размеров: `Teachers.tsx`:22, `GraduatesPage.tsx`:115, `Graduates.tsx`:26, `NewsDetailPage.tsx`:90 и :107, `AchievementCard.tsx`:29-34, `ConcertsPreview.tsx`:77, `Concerts.tsx`:53, `Specialties.tsx`:60, `NewsPage.tsx`:184, `NewsPreview.tsx`:68, `Lightbox.tsx`:107/:127, `OrchestraPage.tsx`:84 → при загрузке блока с 6-13 картинками (Diploms, instruments, vipuskniki) контент сдвигается на сотни пикселей.
- Карточки секций рендерятся после `fetch` (`App.tsx`:42-61) → блоки «Достижения», «Выпускники», «Новости» появляются пустыми и раздвигают сетку (шаг 4).

## 4. TBT / интерактивность

- **Нет code-splitting**: все 12 страниц импортируются статически (`App.tsx`:19-29), `rollupOptions` в `vite.config.js`:99-104 содержит только `input` (main + admin), `manualChunks` отсутствует, `React.lazy`/`Suspense` в репозитории нет. Одна страница = один чанк 231.2 KB, который парсится целиком на любом маршруте.
- `react-markdown` (10.1.0, `package.json`:36) используется только на `/news/:slug` (`NewsDetailPage.tsx`:97), но лежит в общем чанке → платит парсингом на главной, афише, библиотеке.
- **iframe грузятся все сразу**: `VideoCard.tsx`:24-31 — `<iframe>` без `loading="lazy"`. На `/videos` 17 видео (`grep '^    "id":' public/data/videos.json` → 17) → 17 запросов плеера с первого рендера. Источники: 10 rutube и 7 vk (`Group-Object source`), YouTube в данных нет → тянут JS плееров Rutube и VK. Это главный TBT на `/videos`.
- `Header.tsx`:136 — `useState` вызывается внутри функции, которую зовут из `navigation.map()` (`:239`) → хуки в цикле, лишний ре-рендер и риск рассинхрона состояния (шаг 2).
- Длинные списки рендерятся целиком: `NewsPage` 42, `AchievementsPage` 42, `GraduatesPage` 41, `VideosPage` 17, `Specialties.tsx`:58 — 13 инструментов.
- `html { scroll-behavior: smooth }` (`global.css`:13) — при `ScrollToNext`/`ScrollToHash` долгий анимированный скролл, это же блокирует реакцию на следующее нажатие.

## 5. Вес страницы (по замерам папок)

Главная: первый экран (eager) = HTML 2.2 KB + JS 459.4 KB + CSS 98.3 KB + `foto/Full.png` 517.2 KB + 11 фото преподавателей без `lazy` (`Teachers.tsx`:22) ≈ 2.8 MB → **≈ 3.9 MB при первом экране**. При скролле догружаются `AchievementsPreview` (6 дипломов, `.slice(0, 6)` в `AchievementsPreview.tsx`:19, от 0.7 до 2.2 MB каждый), 13 инструментов 6.2 MB, featured-выпускники из 9.6 MB, 3 концерта → **≈ 20–25 MB на страницу**. Страница новости с самой большой галереей — **26.26 MB / 82 `<img>` в DOM** (`NewsDetailPage.tsx`:105-108). Lightbox открывает те же файлы в полном размере (`Lightbox.tsx`:107).

## 6. PWA-кэш (двигатель первого визита)

- `sw.js` прекеширует **37 файлов** (`precacheAndRoute` в `dist/sw.js`), в списке: `index.html`, `admin.html`, `registerSW.js`, `logo_JazzCollege48.svg` (**1504.1 KB**), `logo_type_1.png`, `logo_type_2.png`, `Logo/Лого_full.png` (258.7 KB), `Logo/Logo_var_1.png`, 3 иконки манифеста, **13 PNG инструментов** и PNG из `media/`. Итого на первой загрузке мобильный пользователь скачивает **≈ 8 MB** (в пределах лимита `maximumFileSizeToCacheInBytes: 3145728` = 3 MB/файл, `vite.config.js`:27).
- `globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"]` (`vite.config.js`:26) — jpg (551 файл, 100.9 MB) в прекеше нет, но и кэшируются только png/svg: `runtimeCaching` (`vite.config.js`:28-39) описывает только `/data` (`StaleWhileRevalidate`), галереи (`/media`, `/Diploms`, `/vipuskniki`) кэшируются только браузерным HTTP-кэшем — а `Cache-Control` в репозитории не задан (`public/.htaccess`:1-5), значит он зависит от настроек Apache.
- `registerType: "autoUpdate"` (`vite.config.js`:23) — обновление SW без участия пользователя; при `dist` 168 MB это дорого для трафика.
- `unplugin-imagemin` (`package.json`:64) и `sharp` (`package.json`:60) есть в devDependencies, но `unplugin-imagemin` **не зарегистрирован** в `plugins` (`vite.config.js`:20-81) → мёртвая зависимость; `sharp` можно использовать для WebP/AVIF.

## 7. Деплой: лишнее в web-корне

`npm run build` = `tsc --build tsconfig.node.json && … && vite build` (`package.json`:8) → компилируется NestJS-бэкенд, и в `dist/` попадают **`dist/server/` — 104 файла, 133.2 KB** (26 `.js`, 26 `.js.map`, 26 `.d.ts`, 26 `.d.ts.map`; glob по `dist/server`) и **`dist/types/` — 4 файла, 7.7 KB** (`college.js`, `college.js.map`, `college.d.ts`, `college.d.ts.map`), которые FTP-деплою выкладывается в web-root (`scripts/deploy.js`:21 `resolve(process.cwd(), './dist')`, `:43` `uploadFromDir`). Итог: `/server/content.service.js`, `/server/achievements.service.js` и т. д. — мёртвый код, доступный по HTTP и индексируемый, раскрывает структуру бэкенда; **карты исходников бэкенда (`*.js.map`) тоже выкладываются**, а фронтенд-карт нет (`glob dist/assets/*.map` → 0 совпадений, `sourcemap` в `vite.config.js` не задан). Плюс `dist/Documents_programm/` — 3 PDF (610.1 KB) и `dist/academy/academy_news_04_2026.jpg` 774.9 KB.

## 8. Находки

| Приоритет | Область | Файл/место | Проблема | Как исправить |
|---|---|---|---|---|
| 🔴 | LCP | `Hero.tsx`:9, `Hero.module.css`:9-11, `dist/foto/Full.png` 517.2 KB | Фон hero — CSS-картинка, грузится только после JS, без `preload`/`fetchpriority`; LCP = текст | Заменить на `<img>` в markup с `fetchPriority="high"` и `<link rel="preload">` в `index.html` (код ниже) | **==Выполнено==** (2026-12-01): hero — `<img>` с `width="1664" height="928"` + `fetchPriority="high"` + `alt` ([`src/components/Hero.tsx`](../src/components/Hero.tsx)), картинка в markup и учитывается Яндекс.Картинками; `<link rel="preload" as="image" href="/foto/Full.png" fetchpriority="high">` в [`index.html`:12-13](../index.html). LCP переснять в рантайме (текст hero больше не обязан ждать JS). |
| 🔴 | Вес страницы | `NewsDetailPage.tsx`:105-108; `dist/media/2026/2026-06-12-my-vernulis…` 26.26 MB / 82 файла | Одна новость = 82 полноразмерных фото (26 MB) в DOM, без миниатюр и без ограничения | Ограничить галерею + `<picture>` с миниатюрой, полное фото только по клику через `<a href>` (шаг 4) | **==Выполнено==** (2026-12-01, часть): галерея новости — `<figure>` + `<a href={src}>` с `figcaption` «Фото N из M», `loading="lazy"`, `decoding="async"`, `width`/`height` (краулер и Яндекс.Картинки видят оригинал ссылкой, лайтбокс — усиление). Осталось закрыто (2026-12-01): галерея страницы ограничена первыми 20 миниатюрами (`visibleImages = allImages.slice(0, 20)`, подпись `.galleryMore`), полный список — в лайтбоксе. Осталось: `<picture>`/`srcset` с WebP-миниатюрами (sharp при сборке), вес файлов на диске не снижен. |
| 🔴 | Вес главной | `AchievementsPreview.tsx`:19 (6 × 0.7–2.2 MB), `Specialties.tsx`:58 (6.2 MB), `Teachers.tsx`:22 (2.8 MB без lazy), `Graduates.tsx`:26 (9.6 MB) | Главная при скролле тянет 20–25 MB; 11 фото преподавателей грузятся сразу | `srcset`/`<picture>` с WebP-миниатюрами (sharp при сборке), `loading="lazy"` + `width`/`height` на все контентные img, сканы дипломов сжать до ≤ 200 KB | **==Выполнено==** (2026-12-01, часть): `loading="lazy"` + `width`/`height` + `decoding="async"` распространены на все контентные img (12 файлов, шаг 4 строка 38 отчёта `04`); 11 фото преподавателей грузятся лениво. Осталось: `srcset`/WebP-миниатюры при сборке, сжатие `Diploms` (38.7 MB), удаление 5 неиспользуемых PNG инструментов (`src/data/static/estradaDepartment.ts:58,61,64,67,69`), решение по `daiPrograms.ts`. |
| 🔴 | TBT | `VideoCard.tsx`:24-31 | 17 YouTube-iframe на `/videos` грузятся при первом рендере | `loading="lazy"` на iframe + клик-замена превью (facade, шаг 7 `VideoObject`) | **==Выполнено==** (2026-12-01, часть): `loading="lazy"` на iframe в [`src/components/VideoCard.tsx`](../src/components/VideoCard.tsx):27 (проверено в коде и в бандле) — 17 плеера стартуют по мере скролла, `title` на iframe есть. Осталось: facade (клик-замена превью) — превью есть (`thumbnail` в `videos.json`), схема `VideoObject` отдаёт `embedUrl`/`contentUrl`/`thumbnailUrl`. |
| 🟠 | Code-splitting | `App.tsx`:19-29; `vite.config.js`:99-104 | Один чанк 231.2 KB парсится на всех маршрутах; `react-markdown` только для `/news/:slug` | `React.lazy` + `Suspense` по маршрутам, `manualChunks` для vendor | **Не сделано (2026-12-01)**: `React.lazy` + `Suspense` и `manualChunks` не подключены — один чанк на всех маршрутах (см. `01` §3 строка 58, `08` §2 строка 40). Сделано смежное: удалены страницы-дубли (`VideosPage2.tsx`, `DepartmentPage.tsx`) и мёртвые `PhotosPage.tsx`/`PreviewCard.tsx` с их CSS. Внедрение требует проверки, что Яндекс видит контент ленивых роутов. |
| 🟠 | Формат картинок | `vite.config.js`:70-80; в `dist` 551 jpg / 23 png / 2 webp | Только q75 jpg/png, WebP/AVIF почти нет (2 файла) — 100.9 MB `media/` | Генерация `.webp`/`.avif` рядом с оригиналом при сборке (sharp уже в devDeps) | **Не сделано (2026-12-01)**: генератор WebP/AVIF при сборке не написан — `media/` (100.9 MB) и `Diploms` (38.7 MB) остаются jpg/png. `sharp` подтверждённо работает в песочнице (используется [`scripts/generate-og-image.ts`](../scripts/generate-og-image.ts) и [`scripts/measure-dims.mjs`](../scripts/measure-dims.mjs)). Задача объёмная: 437+53 файлов, нужна схема путей (`<img>`/`srcset`) и проверка, что Яндекс.Картинки индексируют webp. |
| 🟠 | Оптимизация сканов | `dist/Diploms` 38.7 MB / 53 (`public/Diploms` 62.8 MB → только 1.6×) | Сканы дипломов 2.0–2.2 MB, не сжимаются как фото | Отдельный шаг сборки: 1200 px по длинной стороне, q70 → webp (код ниже) | **Не сделано (2026-12-01)**: отдельный шаг сжатия сканов не добавлен — `dist/Diploms` те же 38.7 MB. Запись зависит от строки выше (WebP-конвейер); сканы грузятся лениво (`loading="lazy"`, `width`/`height`), так что CLS нет, вес есть. |
| 🟠 | PWA-прекеш | `vite.config.js`:26-27; `dist/sw.js` (37 записей, `logo_JazzCollege48.svg` 1504.1 KB) | Первый визит скачивает ~8 MB, включая 1.5 MB SVG и 13 PNG инструментов | Сузить `globPatterns` до критического (`*.html`, `*.css`, критические js, иконки Logo), SVG заменить на 20–30 KB, крупные png — runtime-кэш | **==Выполнено==** (2026-12-01, часть): из `public/` удалены все файлы с нулём ссылок, включая прекешиваемые `logo_JazzCollege48.svg` (1.5 MB), `logo_type_1.png`, `logo_type_2.png` и 10 jpg с хеш-именами — они больше не в `dist/` и не в прекеше (после сборки в корне `dist/` остался один png — `og-image.png`). `globPatterns` не сужены (критический js/css/html + иконки Logo по-прежнему в прекеше, `maximumFileSizeToCacheInBytes` 3 MB). Осталось: сузить `globPatterns`, 13 PNG инструментов перевести в runtime-кэш; проверка у повторного посетителя — runtime. |
| 🟠 | Кэш | `public/.htaccess`:1-5, `dist` 168.1 MB | Нет `Cache-Control` для хешированных `/assets/*` (должно быть 1 год immutable), нет gzip/brotli в репозитории | Правила `.htaccess` из шага 5 (`mod_expires`, `DEFLATE`, `brotli`), проверить в рантайме | **==Выполнено==** (2026-12-01): [`public/.htaccess`](../public/.htaccess) — `mod_expires` (картинки/шрифты 1 год, html 0, json 5 мин), `mod_deflate` + задел под `mod_brotli`, no-cache для `sw.js`/`registerSW.js`/`index.html`; отдельный [`public/assets/.htaccess`](../public/assets/.htaccess) — `Cache-Control "public, max-age=31536000, immutable"` (basename хэшированных чанков не совпадает с `<FilesMatch>` в корне). Работоспособность зависит от `AllowOverride` хостинга — проверять `curl -sI` на боевых URL. |
| 🟡 | Деплой | `package.json`:8, `scripts/deploy.js`:43 | `dist/server/` (104 файла) + `dist/types/` + PDF выкладываются в web-root | Исключить серверную сборку из web-деплоя (отдельный `dist-web`), проверять доступность `/server/*.js` | **Не сделано (2026-12-01)**: `dist/server/` (104 файла) и `dist/types/` по-прежнему выкладываются в web-root ([`scripts/deploy.js`](../scripts/deploy.js):40-43). Смягчено: `/server/` и `/data/` закрыты от индексации в [`public/robots.txt`](../public/robots.txt), честный 404 для отсутствующих `.js`/`.json` в [`public/.htaccess`](../public/.htaccess). Осталось: не компилировать NestJS в web-делой (`dist-web`), проверять `curl -sI https://jazzcollege48.ru/server/content.service.js`. |
| 🟡 | Шрифт | `global.css`:19-20 | Системный стек, `font-weight: 500/600/700` рендерится синтетически: на Android/Roboto — тоньше, на Windows — перетяжёлый, иерархия h1/h2 «плывёт» | 1 web-шрифт (2 веса) с `font-display: swap` + `preload`, либо оставить стек и уменьшить число весов до 400/700 | **Оставлено как есть (2026-12-01)**: системный стек сохранён (web-шрифтов нет → CLS по шрифтам 0, FOUT нет, нет запросов к Google Fonts — строка 49 этого отчёта), число весов не сокращали: правка трогает типографику всего сайта и требует согласования с дизайн-системой. |
| 🟡 | Мёртвая зависимость | `package.json`:64 `unplugin-imagemin` | Плагин не подключён в `plugins` (`vite.config.js`:20-81) | Удалить из `package.json` или подключить и убрать `ViteImageOptimizer` | **Не сделано (2026-12-01)**: `unplugin-imagemin` ([`package.json`](../package.json):64) по-прежнему не зарегистрирован в `plugins` (`vite.config.js`:20-81) — мёртвая зависимость, удаление из `package.json` не выполняли (правки в `package.json` ограничены добавлением скриптов сборки). Подключение плагина конфликтует с `ViteImageOptimizer` — решать при внедрении WebP-конвейера (строка 90). |
| 🟢 | Положительное | `global.css`:159-163, `Hero.module.css`:3-4, `lazy` в 8 местах, `Header.tsx`:202, `Footer.tsx`:38, `About.tsx`:52-58, отсутствие web-шрифтов, `modulepreload` vendor, PWA-офлайн | Правильные базовые правила img, dvh-высота hero, `alt`+размеры в шапке/футере/About, шрифтов нет → CLS по шрифтам = 0 | Сохранить; `lazy`/размеры распространить на все img | **==Выполнено==** (2026-12-01, часть): `loading="lazy"` + `decoding="async"` + `width`/`height` на 12 файлах (`Teachers.tsx`, `Graduates.tsx`, `GraduatesPage.tsx`, `NewsPage.tsx`, `NewsPreview.tsx`, `Concerts.tsx`, `ConcertsPreview.tsx`, `Specialties.tsx`, `AchievementCard.tsx`, `OrchestraPage.tsx`, `Lightbox.tsx`, `NewsDetailPage.tsx` — 13 с hero). `lazy`/размеры не остались только у hero (нужен `fetchpriority="high"`) и у cover-картинки новости над складкой. |
| 🟢 | Мелочи | `global.css`:13 `scroll-behavior: smooth` | Долгая анимация скролла, «съедает» быстрые нажатия на CTA | Оставить для accessibility, при `prefers-reduced-motion` выключить | **==Выполнено==** (2026-12-01): правило добавлено — `@media (prefers-reduced-motion: reduce)` в [`src/styles/variables.css`](../src/styles/variables.css) (анимации, `transition` и `scroll-behavior` отключаются, `animation-iteration-count` = 1); JS-прокрутка проверяет ту же настройку через `scrollBehavior()` из [`src/utils/motion.ts`](../src/utils/motion.ts) — `ScrollToTop`, `ScrollToNext`, `ScrollToHash`, `Lightbox`, `YearFilter`, `DrumSelector` и 5 страниц. Проверка с эмуляцией reduced motion — рантайм. |

## 9. Код

**9.1. Hero: LCP-картинка с высоким приоритетом** (`src/components/Hero.tsx`)

```tsx
import { asset } from "../utils/asset";

// фон hero -> реальный <img>: индексируется, грузится с первого запроса, LCP предсказуем
<section id="hero" className={styles.hero}>
  <img
    src={asset("/foto/Full.webp")}
    srcSet={`${asset("/foto/Full-480.webp")} 480w, ${asset("/foto/Full-960.webp")} 960w, ${asset("/foto/Full-1920.webp")} 1920w`}
    sizes="100vw"
    alt="Эстрадный ансамбль Липецкого областного колледжа искусств на сцене"
    width={1920}
    height={1080}
    fetchPriority="high"
    decoding="async"
    className={styles.heroImage}
  />
  <div className={styles.heroOverlay} />
  <div className={styles.heroContent}>{/* h1, CTA как сейчас */}</div>
</section>
```

```css
/* Hero.module.css */
.heroImage { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; }
.heroOverlay { position: absolute; inset: 0; background-color: rgba(0, 0, 0, 0.6); z-index: 0; }
```

**==Выполнено==** (2026-12-01, часть): шаблон внедрён — [`src/components/Hero.tsx`](../src/components/Hero.tsx) рендерит `<img>` с `fetchPriority="high"`, `decoding="async"`, `alt`, `width="1664" height="928"` (реальные пропорции `foto/Full.png`) и `className={styles.heroImage}`, оверлей — существующий `::before`. web-шрифтов нет, `srcSet` с WebP-миниатюрами не подключён (конвейер строки 90–91 не сделан), картинка — `asset("/foto/Full.png")`.

`index.html` — единственный честный preload (он же единственный, что видит краулер и Lighthouse):

```html
<link rel="preload" as="image" href="/foto/Full-960.webp" fetchpriority="high" />
<link rel="preconnect" href="https://www.youtube.com" />
```

**==Выполнено==** (2026-12-01, часть): preload добавлен — [`index.html`:12-13](../index.html) `<link rel="preload" as="image" href="/foto/Full.png" fetchpriority="high">` (href = реальный файл, а не `/foto/Full-960.webp`). `preconnect` не добавлен: iframe грузятся лениво, пред-соединение поднимает лишние запросы на легковесном хостинге (строка 23 отчёта `03`).

**9.2. Code-splitting** (`src/App.tsx` + `vite.config.js`)

```tsx
import { lazy, Suspense } from "react";
const NewsPage = lazy(() => import("./pages/NewsPage"));
const NewsDetailPage = lazy(() => import("./pages/NewsDetailPage"));
const AfishaPage = lazy(() => import("./pages/AfishaPage"));
const LibraryPage = lazy(() => import("./pages/LibraryPage"));
const VideosPage = lazy(() => import("./pages/VideosPage"));
const AchievementsPage = lazy(() => import("./pages/AchievementsPage"));

<Suspense fallback={<p className={styles.loading}>Загрузка…</p>}>
  <Routes>…</Routes>
</Suspense>
```

```js
// vite.config.js, build.rollupOptions
output: {
  manualChunks: {
    vendor: ["react", "react-dom", "react-router-dom", "zustand"],
    markdown: ["react-markdown"],
  },
},
assetsInlineLimit: 2048,
build: { target: "es2020" },
```

**Не сделано (2026-12-01)**: `React.lazy` + `Suspense` + `manualChunks` не внедрены (строки 89, 58 отчёта `01`); `package.json` и `vite.config.js` в этом шаге не трогали, кроме скриптов сборки. Внедрение требует проверки, что Яндекс снимает снимок ленивых роутов.

**9.3. sizes/miniatures при сборке** (`scripts/generate-webp.ts`, sharp есть в `package.json`:60)

```ts
import sharp from "sharp";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const WIDTHS = [480, 960, 1920];
const DIRS = ["public/media", "public/Diploms", "public/vipuskniki", "public/foto"];

for (const dir of DIRS) {
  for (const file of await readdir(dir, { recursive: true })) {
    const p = join(dir, file);
    if (!/\.(jpg|jpeg|png)$/i.test(p)) continue;
    const { width } = await stat(p).then(() => sharp(p).metadata());
    for (const w of WIDTHS) {
      if (w >= width) break;
      await sharp(p).resize({ width: w }).webp({ quality: 72 }).toFile(`${p.replace(/\.(jpg|jpeg|png)$/i, "")}-${w}.webp`);
    }
    // сканы дипломов: один webp 1200px q70
    if (dir.endsWith("Diploms")) {
      await sharp(p).resize({ width: 1200 }).webp({ quality: 70 }).toFile(`${p.replace(/\.(jpg|jpeg|png)$/i, "")}-scan.webp`);
    }
  }
}
```

**Не сделано (2026-12-01)**: `scripts/generate-webp.ts` не написан (строки 90–91). `sharp` проверенно работает (используется в [`scripts/generate-og-image.ts`](../scripts/generate-og-image.ts) и [`scripts/measure-dims.mjs`](../scripts/measure-dims.mjs)), объём — 437 + 53 + 40 файлов: нужен конвейер + `<picture>`/`srcset` и проверка индексирования webp в Яндексе.

```jsonc
// package.json
"build": "tsx src/server/utils/generate-static-data.ts && tsx scripts/generate-webp.ts && tsx scripts/generate-sitemap.ts && vite build"
```

**9.4. Универсальное правило для всех контентных картинок** (пример — `src/components/Teachers.tsx`:22)

```tsx
<img
  src={teacher.image}
  alt={teacher.name}
  width={400}
  height={500}
  loading="lazy"
  decoding="async"
  className={styles.teacherCardImage}
/>
```

`width`/`height` берём из реальных пропорций файла и задаём в CSS `aspect-ratio` карточки, чтобы картинка не сдвигала сетку (CLS).

**==Выполнено==** (2026-12-01): правило применено на всех контентных img — `width`/`height` из реальных размеров файла (замер `sharp`), `loading="lazy"` и `decoding="async"`; список 13 файлов и пропорции — строка 38 отчёта `04`. `aspect-ratio` есть у карточек, где он был исходно (галерея новости, карточка достижения).

**9.5. iframe-фасад** (`src/components/VideoCard.tsx`:24-31)

```tsx
const [active, setActive] = useState(false);
{active ? (
  <iframe src={embedUrl} title={video.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className={styles.videoFrame} />
) : (
  <button className={styles.videoFacade} onClick={() => setActive(true)} aria-label={`Смотреть: ${video.title}`}>
    <img src={asset(`/videos/preview/${video.id}.webp`)} alt={video.title} width={640} height={360} loading="lazy" />
  </button>
)}
```

**==Выполнено==** (2026-12-01, часть): на iframe в [`src/components/VideoCard.tsx`](../src/components/VideoCard.tsx):27 стоит `loading="lazy"` — 17 плеера грузятся по мере скролла (строка 88). Фасад (кнопка-превью вместо iframe) не внедрён: `thumbnail` в данных есть, превью — превью без `<button>`-обёртки; схема `VideoObject` (`videoSchema` в [`src/utils/schema.ts`](../src/utils/schema.ts)) отдаёт `embedUrl`, `contentUrl`, `thumbnailUrl`.

**9.6. Ограничение галереи** (`src/pages/NewsDetailPage.tsx`:105-108)

```tsx
const [shown, setShown] = useState(20);
{item.gallery.slice(0, shown).map((src, index) => (
  <figure key={src} className={styles.galleryFigure}>
    <a href={src}>
      <img src={thumbnail(src)} alt={`${item.title} — фото ${index + 1}`} width={320} height={240} loading="lazy" decoding="async" />
    </a>
    <figcaption>{item.title} — фото {index + 1}</figcaption>
  </figure>
))}
{item.gallery.length > shown && (
  <button className={styles.moreBtn} onClick={() => setShown(s => s + 20)}>Показать ещё {Math.min(20, item.gallery.length - shown)}</button>
)}
```

**==Выполнено==** (2026-12-01, часть): галерея новости ([`src/pages/NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx)) — `<figure>` + `<a href={src}>` + `<figcaption>` «Фото N из M» + `loading="lazy"`, `width`/`height`, `decoding="async"`. Ограничение по 20 фото сделано (2026-12-01): сетка — `visibleImages = allImages.slice(0, 20)` + подпись `.galleryMore` ([`src/pages/NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx), [`NewsDetailPage.module.css`](../src/pages/NewsDetailPage.module.css)), полный список — в лайтбоксе. Осталось: `thumbnail(src)` и WebP — вес файлов на диске (26 MB) не снижен.

**9.7. Не деплоить сервер в web-root** (`package.json`:8, `scripts/deploy.js`:21)

```jsonc
// separate web build: vite outputs only to dist-web, deploy uploads dist-web
"build": "tsx src/server/utils/generate-static-data.ts && tsx scripts/generate-webp.ts && tsx scripts/generate-sitemap.ts && vite build",
"deploy": "npm run build && node scripts/deploy.js"
```

```js
// scripts/deploy.js — меняем локальную папку
const LOCAL_DIR = process.env.DIST_DIR || "./dist-web";
```

**Не сделано (2026-12-01)**: `dist-web` не введён — [`scripts/deploy.js`](../scripts/deploy.js):21,40-43 по-прежнему выкладывает весь `dist/`, включая `dist/server/` (104 файла) и `dist/types/`; `/server/` закрыт от индексации в [`public/robots.txt`](../public/robots.txt) (строка 94).

## 10. Проверить в рантайме (по коду не измерить)

1. Lighthouse (мобильный профиль, Slow 4G) для `/`, `/news/:slug`, `/videos`, `/achievements`: LCP, CLS, TBT, Score. Без замера в браузере утверждать «LCP = 4 с» нельзя.
2. `curl -sI -H 'Accept-Encoding: br,gzip' https://jazzcollege48.ru/assets/main-DO7xD8oF.js` — есть ли brotli/gzip (в репозитории ни `mod_brotli`, ни `mod_deflate`).
3. `curl -sI https://jazzcollege48.ru/assets/main-DO7xD8oF.js` и `…/media/…` — `Cache-Control`/`Expires`/`Vary`: хешированные ассеты должны быть `max-age=31536000, immutable`.
4. `curl -sI https://jazzcollege48.ru/server/content.service.js` — убедиться, что серверные файлы закрыты (403) или удалены из деплоя.
5. Weightfront/`curl -sI` для `dist/foto/Full.png`, 3 самых крупных сканов `Diploms`, 10 файлов `media` — реальный размер по сети.
6. Chrome DevTools → Coverage: сколько байт из 231.2 KB главной страницы реально исполняется на `/afisha`.
7. Network-панель на `/videos`: сколько iframe-запросов с первого рендера (17) и сколько уходит на YouTube-плеер.
8. Chrome DevTools → Application → Precache: фактический объём прекеша в CacheStorage (по списку `sw.js` ≈ 8 MB).
9. GSC → «Отчёты Core Web Vitals» + Яндекс.Вебмастер → «Качество страниц»/«Мобильные страницы»: реальные значения по реальным URL (GSB/CRUX).
10. PageSpeed API / WebPageTest с мобильной эмуляцией — для 12 маршрутов, особенно главная и самая большая новость.
11. `screaming frog` (JS-рендеринг) → колонка Page Weight: какие страницы > 10 MB.

Итог шага: сайт **закрыт шрифтами** (нет web-fonts → нет CLS/FOUT) и имеет грамотные базовые CSS-правила, но платит 459 KB JS на каждом маршруте, CSS, блокирующим рендер, и десятками мегабайт картинок на страницу: LCP главной — текст, галерея новости — 26 MB, сканы дипломов — 2 MB каждый. Дешёвый путь: `<img fetchPriority>` + preload для hero, `React.lazy` + `manualChunks`, WebP/AVIF миниатюры через sharp, `lazy`+`width`/`height` на все контентные img, `loading="lazy"` на iframe, и сузить прекеш PWA.
