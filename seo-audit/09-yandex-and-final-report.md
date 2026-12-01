# Шаг 9. Специфика Yandex и итоговый отчёт

Аудит завершён: 8 отчётов в `seo-audit/` (`01`–`08`). Финальный шаг: Yandex-специфика, сводная таблица находок, топ-5 критичных исправлений, оценки по категориям, сводный список рантайм-проверок.

---

## 1. Специфика Yandex для этого сайта

### 1.1 JS-рендеринг — главный фактор
Факт: чистый CSR (`src/main.tsx:10-12` `createRoot`), `dist/index.html:31` — пустой `<div id="root"></div>`; контент появляется после `fetch` (`src/data/newsLoader.ts:23`, `videosLoader.ts:19`, `graduatesLoader.ts:20`, `achievementsLoader.ts:20`), `Helmet` рендерится только после данных (`src/pages/NewsPage.tsx:110-113`).

Yandex индексирует JS-рендеринг (в Вебмастере отдельный инструмент «JS-рендеринг»), но с ограничениями по времени исполнения и без пользовательских действий: снипет, картинки и факторы скорости считаются по первичному HTML. Пустой HTML + контент после `fetch` = риск неполной индексации ~54 страниц.

Мигрировать на Next.js не нужно (обоснование в `seo-audit/01-struktura-i-render.md`): у проекта уже есть всё для пререндера — `package.json:8` запускает `generate-static-data.ts` до `vite build`, `public/data/*.json` закоммичены. Условия: загрузчики для пререндеренных страниц читают JSON синхронно (не `fetch`), `Helmet` собирает meta на билде. Инструменты: `vite-ssg`, `vite-plugin-prerender`, `react-snap`.

Проверять: Яндекс.Вебмастер → «JS-рендеринг», «Статистика индексирования» (доля проиндексированных из 54 URL), «Важные фрагменты кода».

### 1.2 Микроразметка: Microdata рядом с JSON-LD
Yandex читает JSON-LD, для событий, видео и аудио охотнее использует микроразметку. Практический минимум — дублировать `Event` и `VideoObject` микроразметкой на карточках (JSON-LD-генератор готов в `seo-audit/07-structured-data.md`, §3.3–3.4).

```tsx
// src/components/Concerts.tsx:70-80 — карточка события с Microdata (замена, proposed)
<article
  className={styles.concertCard}
  itemScope
  itemType="https://schema.org/Event"
  itemProp="event"
>
  <meta itemProp="name" content={concert.title} />
  <meta itemProp="startDate" content={concert.date} />
  {realVenue(concert.venue) && (
    <span itemProp="location" itemScope itemType="https://schema.org/Place">
      <span itemProp="name">{realVenue(concert.venue)}</span>
    </span>
  )}
  <h3 className={styles.concertCardTitle}>{concert.title}</h3>
</article>
```

`realVenue()` — фильтрация `null` и строки `"null"` (см. §1.4). Валидаторы: `validator.w3.org/micrordata` (Яндекс.Валидатор микроразметки) и validator.schema.org.

### 1.3 Yandex Video
- 17 видео: **10 `source: "rutube"`, 7 `source: "vk"`** (`Group-Object source`); **`description: null` у 5**, поля `thumbnail` в данных нет (`PSObject.Properties.Name` список: `date`, `description`, `id`, `legacy_id`, `source`, `title`, `video_url`, `videoUrl`). `getEmbedUrl` (`src/utils/videoUtils.ts:4-12`) для rutube уже отдаёт `https://rutube.ru/play/embed/<id>` (`:12`), для vk — `https://vk.com/video_ext.php?oid=…&id=…` (`:33`) → `VideoObject.embedUrl` готов для всех 17; `contentUrl` = `videoUrl` (`videos.json:10`). 3 ссылки приватные (`/video/private/<id>/?p=<token>`, `videos.json:40,120,130`) — для них embed строится как `play/embed/private/<id>` (`videoUtils.ts:9-11`); играется ли такой embed без токена — **требует проверки в рантайме**.
- iframe грузятся eagerly (`src/components/VideoCard.tsx:24-30`, `loading="lazy"` нет) — 17 встроено сразу; для Yandex Video важен прямой embed-адрес и превью.
- `public/data/videos.json` превью не содержит → `VideoObject.thumbnailUrl` не построить: генерировать `public/videos/preview/<id>.webp` на билде (sharp, код в `seo-audit/06-performance.md`, §5).
- `/videos2` (`src/pages/VideosPage2.tsx:102`, `h1` «Видео (v2)») — дубль `/videos`: `301` + `canonical` + `noindex`, schema туда не ставить.
- `src/pages/VideosPage2.tsx:60` — рантайм-зависимость от `cloud-api.yandex.net` ( резолвинг Yandex Disk-ссылок): не SEO-фактор, но лишние внешние запросы и чужие iframe; при пререндере эти страницы не пререндерятся.

### 1.4 Yandex.Афиша (события)
- `startDate` — ISO-дата в JSON есть (`public/data/afisha.json:6` `"2026-03-31"`, `:27` `"2026-03-06"`) → `Event.startDate` строится из `date`, с `time` при валидном значении.
- Два события сериализуют строковый `"null"`: `public/data/afisha.json:28-29` и `:49-50` (`"time":"null"`, `"venue":"null"`). Строка проходит проверки на истинность → на главной и `/afisha` виден мусор «📍 null» / «🕐 null» (`src/components/Concerts.tsx:78` — без guard'а, `:79`; `src/components/ConcertsPreview.tsx:103-104` — с guard'ом). Yandex считает такой текст мусорным и он попадёт в `Event.location`.
- `offers.url` и `eventAttendanceMode` не построить: маршрута события нет, только список (`src/pages/AfishaPage.tsx:73-88`) → добавить `/afisha/:slug` (slug чистый ASCII, `afisha.json:25` и др.).
- Фид в Яндекс.Афиша — партнёрская интеграция (вне кода, бизнес-шаг).

### 1.5 «Карточка организации»
- Данные: `src/data/static/collegeInfo.ts:4-9` — `name`, `shortName` «ЛОКИ им. К.Н. Игумнова», адрес «Липецкая обл., г. Липецк, ул. Студенческий Городок, д. 6», `+7 (4742) 41-41-71`, `jazzcollege48@yandex.ru`.
- `src/components/Contacts.tsx:44` рендерит `http://lokiigumnova.gosuslugi.ru` → в `sameAs` и в карточке нужен `https://`.
- Телефон на сайте не кликабельный: `tel:`-блок закомментирован (`src/components/Contacts.tsx:30-35`), хотя номер есть в `src/data/static/collegeInfo.ts:7` → раскомментировать (`<a href={`tel:${collegeInfo.phone.replace(/\s/g, '')}`}>`) и добавить `telephone` в `EducationalOrganization`/`LocalBusiness`; для Яндекса кликабельный номер в карточке — фактор конверсии.
- Адрес уже ссылается на Яндекс.Карты (`src/components/Contacts.tsx:21-28`, `https://yandex.ru/maps/?text=…`, `rel="noopener noreferrer"` `:24`) ✅; `mailto:` есть (`:38-40`).
- Форма отправляется на Formspree (`src/components/Contacts.tsx:50`, `ContactForm formspreeEndpoint="https://formspree.io/f/mykqvbzr"`) → на неё вешать событие Метрики (см. §1.8).
- `schema.logo`: `public/Logo/jazzcollege48_icon_192x192.png` (manifest icon), а не `Logo_var_1.png` 1249.2 KB (используется в `src/components/About.tsx:52-58`).
- `address` → `PostalAddress`: `addressLocality` «Липецк», `addressRegion` «Липецкая область», `streetAddress` «ул. Студенческий Городок, д. 6», `addressCountry` «RU».
- `openingHours` и `foundingDate` в репозитории нет → добавить вручную (внешние данные).
- Завести/подтвердить карточку в Яндекс.Бизнес; «Карточка организации» в Поиске привязывается к `EducationalOrganization` (готовый код — `seo-audit/07-structured-data.md`, §3.1).

### 1.6 Yandex Images
- Все 29 `<img>` с `alt` (`grep '<img\b'` по `src`), alt привязан к именам сущностей — база для Yandex Images есть.
- Файлы с кириллицей и пробелами в путях не загружаются: `src/data/static/graduates.ts:91,100,109` (`asset("/vipuskniki/2026 Шишкина Варвара.jpg")` и т. п. — на диске имена транслитерированы), `public/data/achievements.json:414,416` (`/Diploms/полянский.jpg`), uppercase `.JPG` (`:427-481`); `src/utils/asset.ts:5-12` не экранирует URL. Yandex Images не засчитывает негрузящиеся картинки.
- 13 сканов дипломов 2.0–2.2 MB (`dist/Diploms/*`) → resizing 1200 px по длинной стороне, q70, webp; в `NewsArticle.image` — полный URL cover (`public/data/news.json:11`-тип).
- `og-image.png` отсутствует (`index.html:17` ссылается) → нет картинки снипта; `favicon.svg` отсутствует (`index.html:5`), `logo_minimalist.svg` отсутствует (`dist/admin.html:5`).

### 1.7 robots.txt / sitemap по требованиям Yandex
- `public/robots.txt` нет (glob по `public`), `public/sitemap.xml` нет, файлов верификации нет; `grep 'robots|sitemap'` по `src` → 0.
- Механика деплоя обязательна: `scripts/deploy.js:40` `clearWorkingDir()` вычищает удалённый корень, `:43` `uploadFromDir('./dist')` → все SEO-файлы живут в `public/` (попадают в `dist/`).
- Sitemap: 12 статических маршрутов (`src/App.tsx:86-99`) + 42 новости (42 `"slug":` в `public/data/news.json`) ≈ 54 URL, с `lastmod` из ISO-дат; `photoalbums.json` не включать (страница `PhotosPage.tsx` не имеет роута); тестовые альбомы `public/media/2026-07-11-test*`, `2026-07-06-testovaya-novost`, орфан-дубль `2026-06-13-...-mjf2026-1783541696602` исключить.
- `X-Robots-Tag: noindex` для `/admin*` и `Cache-Control` для `/data/*.json` — Apache-конфиг: `public/.htaccess` — 5 строк, только SPA-fallback (`:3-5`), директив нет.
- Мягкие 404: `.htaccess:3-5` отвечает 200 + `index.html` на любой путь; роута 404 нет (`src/App.tsx:86-99`, `path="*"` отсутствует); `src/pages/NewsDetailPage.tsx:50` «Новость не найдена.» отдаёт 200. Yandex детектит мягкие 404 в Вебмастере.

### 1.8 Яндекс.Вебмастер и Метрика
- Файл верификации отсутствует, Метрика не подключена (`grep 'metrika|gtag|analytics'` по `index.html` → 0) → установить Метрику с Webvisor; Yandex использует данные Метрики как факторы качества; трекать отправку формы (`src/components/ContactForm.tsx`).
- Механика формы (для цели Метрики): форма свёрнута по умолчанию — `useState(false)` (`ContactForm.tsx:9`), `<form>` рендерится только при `isOpen` (`:43-60`), кнопка «Написать сообщение» (`:38-41`). Цель: событие по клику на `button[type=submit]` (`:53`) — она `disabled` во время отправки (`status === 'submitting'` `:53`); успешный ответ — `status === 'success'` и текст «Сообщение успешно отправлено!» (`:26,57`), ошибка — `:29,58`. Поля обязательны: `name` `:45`, `phone` `:46`, `email` `:47`, `message` `:48`; honeypot `_gotcha` скрыт (`:51`) — в цель не включать.
- Инструменты, по которым сверять после правок: «Важные фрагменты кода», «JS-рендеринг», «Статистика индексирования», «Мягкие 404», «Структура данных», «Карта сайта», «Топ-100», «Анализ индексирования», «Внешние ссылки».

### 1.9 Yandex-специфичные находки из кода
| Приоритет | Файл/место | Находка |
|---|---|---|
| 🟡 | `public/data/afisha.json:28-29,49-50` | строковый `"null"` → видимый мусор «📍 null»/«🕐 null», `Event.location` не построить |
| 🟡 | `src/pages/DaiPage.tsx:8-11`, `src/pages/DepartmentPage.tsx:4-6` | stub-страницы индексируются; description буквально «…находится в разработке» |
| 🟡 | `public/data/news.json:722,943` | 2 новости с пустым `description` → пустой `meta description` (`NewsDetailPage.tsx:63` отдаёт сырое поле) |
| 🟡 | `public/data/news.json:7` | description обрывается на середине слова («…своей эне») → clamp 160 символов |
| 🟡 | `public/data/news.json:38` | эмодзи в title (`🎷✨ … 🔥`) → шумный снипет |
| 🟡 | `vite.config.js:42-43` | PWA-манифест: `name` «Музыкальное искусство эстрады», `short_name` «МИЭ» ≠ бренд «ЛОКИ им. К.Н. Игумнова» |
| 🟡 | `vite.config.js:26-27` | precache ~8 MB (37 entries, включая 1504.1 KB SVG `logo_JazzCollege48.svg`), `autoUpdate` + `skipWaiting` |
| 🟡 | `src/styles/global.css:12-14,26,113-124,131-134` | нет `@media (prefers-reduced-motion)` при `scroll-behavior:smooth` и transition-анимациях |
| 🟡 | `public/*` (10 изображений) | indexable junk в корне сайта (`1HmwS.jpg`, `image (11).jpg`, `OAn2hvGrcGyTM8iq…-C.jpg` и т. п.), grep имён по `src` → 0 |
| 🟡 | `dist/server` (104 файла), `dist/types` | бэкенд-код в web-root (`scripts/deploy.js:43`) |
| 🟢 | `src/utils/videoUtils.ts`, ISO-дат, ASCII-slug'и (`grep '"slug": ".*[а-яА-Я].*"'` по `public/data` → 0), `base:"/"` (`vite.config.js:14`) | база для schema и crawlable URL уже есть |

### 1.10 Турбо-страницы и региональность (пункт чек-листа 9.2)
- Турбо-страницы Яндекса (и AMP-поддержка, закрытая в 2022 году) применять не к чему: в проекте нет AMP/turbo-разметки — `grep 'turbo|amp'` по `src` даёт 14 совпадений, все из них `clamp(` в CSS (`NewsPage.module.css:13,21`, `Hero.module.css:74,145`, `-webkit-line-clamp` в карточках) и комментарии-примеры в `videoUtils.ts:8-9`; `index.html` AMP-тегов не содержит.
- Практический эквивалент для Яндекса — мобильная адаптивность: `viewport` (`index.html:6`), media-queries `max-width:768px` (`global.css:173-181` и по модулям), `min-height:100dvh` hero (`Hero.module.css:3-4`). Единственная доступностная дыра — нет `@media (prefers-reduced-motion)` (см. §1.9).
- Региональность: регион в Яндексе определяется сетями/гео + данными карточки организации. Проект привязан к Липецку: адрес `collegeInfo.ts:6`, телефон `:7`, рендер в `Contacts.tsx`; завести карточку в Яндекс.Бизнес с координатами и проверить «Региональность»/«Гео-сетевые факторы» в Вебмастере (вне кода).

---

## 2. Сводная таблица находок (шаги 1–9)

«Пример кода» — короткие образцы в этой таблице; полные сниппеты — по ссылке в отчёте соответствующего шага.

| Приоритет | Область | Файл/место | Проблема | Как исправить | Пример кода / где смотреть |
|---|---|---|---|---|---|
| 🔴 | Индексация | `dist/index.html:31`, `src/main.tsx:10-12` | CSR: пустой root, контент и meta после `fetch` → робот видит пустой HTML | Пререндер/SSG на билде из `public/data/*.json` | `vite-ssg` / `react-snap`; `01` §4, `06` §рантайм |
| 🔴 | Индексация | нет `public/robots.txt` | нет robots, нет ссылки на sitemap | `public/robots.txt` + `Sitemap:` | `User-agent: *`<br>`Disallow: /admin`<br>`Sitemap: https://jazzcollege48.ru/sitemap.xml` |
| 🔴 | Индексация | нет `public/sitemap.xml` | ~54 URL не заявлены | sitemap + `lastmod` из ISO-дат | `<url><loc>https://jazzcollege48.ru/</loc><lastmod>2026-06-13</lastmod></url>` |
| 🔴 | Индексация | `dist/admin.html:5-13`, `.htaccess:3-5`, `src/App.tsx:86-99` | admin без `noindex`; 200 + index.html на любой путь; нет роута 404 | `noindex` meta + `X-Robots-Tag` + роут `path="*"` | `<meta name="robots" content="noindex,nofollow" />` |
| 🔴 | Метаданные | `src/App.tsx:37-77`, `GraduatesPage.tsx`, `VideosPage.tsx`, `VideosPage2.tsx`, `DepartmentPage.tsx` | 5 URLs без `Helmet` → title/description из `index.html:7,10` | `Helmet` на всех 12 страницах | см. `03` §3 |
| 🔴 | Метаданные | `index.html:17` | `og-image.png` отсутствует → нет картинки снипта | файл 1200×630 по brand-логотипу | `public/og-image.png` |
| 🔴 | Структурированные данные | `index.html` (30 строк), `src` (grep JSON-LD → 0) | ни одной схемы | статический `@graph` `EducationalOrganization`+`WebSite` | `07` §3.1 |
| 🔴 | Структурированные данные | `NewsDetailPage.tsx:61-79` (42 URL) | `NewsArticle` отсутствует | генератор из JSON + `<JsonLd/>` | `07` §3.2, §3.3 |
| 🔴 | Производительность | `src/components/Hero.tsx:9`, `Hero.module.css:9-11` | LCP через CSS-`background-image`, 517 KB, preload/preconnect нет | `<img fetchPriority="high">` + preload в `index.html` | `06` §2 |
| 🔴 | Производительность | `NewsDetailPage.tsx:105-108` | галерея целиком в DOM: album `dist/media/2026-06-12-...` 26.3 MB / 82 файла | `.slice(0,20)` + «Показать ещё» + webp | `06` §3 |
| 🔴 | Производительность | `Specialties.tsx:58-60`, `Teachers.tsx:22`, `Graduates.tsx:26-30` | главная грузит ~20–25 MB (источники 1.7–2.1 MB) | webp 960/1920, lazy, width/height | `06` §3 |
| 🔴 | Производительность | `VideoCard.tsx:24-30` | 17 eager iframe на `/videos` | facade (lite-player) c `fetchPriority` | `06` §4 |
| 🟠 | Производительность | `src/App.tsx:19-29`, `dist/index.html:25-28` | 459.4 KB JS (137.7 gzip) + 98.3 KB CSS render-blocking, код-сплиттинга нет | `React.lazy` + `Suspense` + `manualChunks` | `06` §2 |
| 🟠 | Производительность | `package.json:64`, `vite.config.js:21-80` | WebP не генерируется: `unplugin-imagemin` в devDeps, но не зарегистрирован в plugins (только `ViteImageOptimizer` `:70-80`), в `dist` 2 WebP | sharp-скрипт конвертации | `06` §5 |
| 🟠 | Производительность | `vite.config.js:26-27` | precache ~8 MB, `autoUpdate` | сузить `globPatterns`, выкинуть 1.5 MB SVG | `06` §6 |
| 🟠 | Инфраструктура (кэш) | `public/.htaccess:1-5` | нет `Cache-Control`, gzip/brotli, `X-Robots-Tag` | Apache-конфиг (runtime) | `Header set Cache-Control "/data" "max-age=60, must-revalidate"` |
| 🟠 | Контент-пайплайн | `src/admin/store.ts:5` | `API_BASE_URL = 'http://localhost:4000'` → публикация в проде невозможна | base из env + https | `seo-audit/08-css-modules-zustand.md` §4 |
| 🟠 | Индексация | `VideosPage2.tsx:102` | `/videos2` — дубль `/videos`, `h1` «Видео (v2)» | `301` → `/videos` + `noindex` | `RewriteRule ^/videos2$ /videos [R=301,L]` |
| 🟠 | Индексация | `vite.config.js:28-39` | SW `StaleWhileRevalidate` `/data` (statuses `[0,200]`) кэширует мягкий 404 у повторных посетителей | `NetworkFirst`/`NetworkOnly` + `precacheManifest` revision | `08` §4 |
| 🟠 | Метаданные | `NewsDetailPage.tsx:64` | `canonical` только на 2 страницах | `link rel="canonical"` на всех | `<link rel="canonical" href={"https://jazzcollege48.ru"+location.pathname} />` |
| 🟠 | Семантика | `src/pages/AfishaPage.tsx:57` | нет `h1`: заголовок страницы — `h2` | поднять `h2` → `h1` (класс `styles.title` сохранить) | `<h1 className={styles.title}>Анонсы концертов…</h1>` |
| 🟠 | Семантика | `NewsDetailPage.tsx:85`, `VideoCard.tsx:38-42` | даты plaintext, `toLocaleDateString`, нет `<time>` | `<time dateTime={iso}>` | `<time dateTime={item.date}>{formatDate(item.date)}</time>` — **==Выполнено==** (2026-12-01): [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx) — `<time className={styles.date} dateTime={item.date}>`, [`VideoCard.tsx`](../src/components/VideoCard.tsx) — `<time dateTime={video.date}>` (fallback «Дата не указана» оставлен текстом); ISO уходит в `datePublished`/`dateModified`/`startDate` схем |
| 🟠 | Семантика / CLS | 23 из 29 `<img>` (список: `Teachers.tsx:22`, `GraduatesPage.tsx:115-119`, `Graduates.tsx:26-30`, `NewsDetailPage.tsx:90`, `Lightbox.tsx:107-111,127-131`) | нет `width`/`height` → сетка прыгает при lazy-подгрузке | размеры из исходника + `aspect-ratio` в CSS | `06` §3, `08` §2 |
| 🟠 | Структурированные данные | `afisha.json:28-29,49-50` | строковый `"null"` ломает `Event.location` | чистить при сохранении и при чтении | `real(v) = v && v !== 'null' ? v : null` |
| 🟠 | Структурированные данные | маршрута события нет (`AfishaPage.tsx:73-88`) | `Event.url`/`offers.url` не построить | добавить `/afisha/:slug` | `07` §3.4 |
| 🟠 | Структурированные данные | `videos.json` без превью | `VideoObject.thumbnailUrl` не построить | генерировать превью на билде | `07` §3.5 |
| 🟡 | Индексация | `public/*` (10 изображений) | indexable junk в корне | перенести в `public/assets/`, удалить | `05` §5 |
| 🟡 | Индексация | `public/media/2026-07-11-test*`, `2026-07-06-testovaya-novost` | тестовые альбомы задеплоены | удалить, исключить из sitemap | `05` §5 |
| 🟡 | Индексация | `dist/server` (104 файла, 133.2 KB; из них 26 `.js.map` — карты исходников), `dist/types` (4 файла, 7.7 KB) | бэкенд-код и его source maps в web-root (`scripts/deploy.js:21,43`) | деплоить `dist-web` (только статика+медиа), фронтенд-карт нет (`glob dist/assets/*.map` → 0) | `scripts/deploy.js:21` `const localPath = resolve(process.cwd(), './dist-web');` |
| 🟡 | Метаданные | `index.html:5`, `dist/admin.html:5` | `favicon.svg`, `logo_minimalist.svg` отсутствуют → мягкий 404 иконок | реальные файлы | `03` §2 |
| 🟡 | Метаданные | `news.json:722,943`, `news.json:7` | пустые/обрезанные description | заполнять, clamp 160 символов | `item.description.slice(0,160)` |
| 🟡 | Семантика | `NewsDetailPage.tsx:97` | `ReactMarkdown` без `components`: будущие `#` → `h1` в статье, `![]` → `img` с пустым alt | маппинг `h1→h3`, `img` c alt | `04` §5 |
| 🟡 | Семантика | `Header.tsx:141-147` (mobile-`<button>`, `onClick` `:143`), `Header.tsx:148-166` (`{dropdownOpen && …}`), `Header.tsx:90` (desktop-`<button>`), `Header.tsx:87-88` (`onMouseEnter`/`onMouseLeave`), `_header_nav.module.css:146,156-158,174-177` | Оба trigger без `aria-expanded`/`aria-controls`; десктопное меню открывается только по hover — в файле нет `:focus`/`:focus-within` (grep `hover|focus` → только `:hover`); `visibility:hidden`+`pointer-events:none` снимает дочерние ссылки из tab-порядка; мобильные дети условно рендерятся → их нет в DOM для робота | aria + `onFocus`/`onBlur`, мобильные дети всегда в DOM через CSS-класс (код `08` §3) | `08` §3, `02` §2 |
| 🟡 | Семантика | `Lightbox.tsx:107-111,127-131` (до правок) | alt «Фото N»/«Миниатюра N» — нет описания | alt из подписей галереи | `alt={captured[index] ?? item.title}` | **==Выполнено==** (2026-12-01): alt большого кадра = `${title} — фото N из M` (`Lightbox.tsx:126`; `title` — новый необязательный проп, `NewsDetailPage.tsx:148` передаёт `item.title`); миниатюры — `alt=""` `:156` (декоративные, имя даёт `aria-label` кнопки `:151`). Осталось: уникальные подписи в `photoalbums.json`. |
| 🟡 | Семантика / доступность | `Lightbox.tsx:94,97,124,127-133,136` (до правок); `DrumSelector.tsx:89-105` | Lightbox: `div onClick` без `role="dialog"`/`aria-modal`, кнопки `✕`/`‹`/`›` без `aria-label`, миниатюры `<img onClick>` не фокусируются; пикер барабанов меняется только колесом/свайпом (`onWheel` `:92`), нет `tabIndex`/`onKeyDown`/`role="listbox"`. Grep `tabIndex|onKeyDown|onKeyUp|role=` по `src` → 2 совпадения, оба в `Lightbox.tsx` (`:106`, `:109`) | `role="dialog"`+`aria-modal`, `aria-label` на кнопки, миниатюры как `<button>`, пикер — `role="listbox" tabIndex={0} onKeyDown` или нативный `<select>` | код в `04` §6. **==Выполнено==** (2026-12-01, Lightbox): `role="dialog"` + `aria-modal` + `aria-label` + `tabIndex={-1}` на контейнере (`:103-111`), `aria-label` на `✕` `:114` / `‹` `:143` / `›` `:164`, миниатюры — `<button>` с `aria-label`/`aria-current` (`:146-161`) + внутренний `alt=""` `width`/`height` `:154-160` (CSS `.thumbBtn` + `.thumbBtn:focus-visible`), фокус в окно при открытии и возврат при закрытии (`:37-56`); Escape/←/→ были (`:40-44`). Осталось: DrumSelector + dropdown. |
| 🟡 | Семантика | нет `<figure>`/`<figcaption>`, breadcrumb-навигации | подписи и путь не машинно-читаемы | `figure`+`figcaption`, `BreadcrumbList` | `02` §2, `06` §3 |
| 🟡 | CSS / CLS | `dist/index.html:27-28`, `main-BTLdfYC0.css` (96.8 KB / 14.1 gzip) | CSS всех страниц в одном blocking-блоке (hero-стили 7 страниц на главной); критического CSS нет | инлайн критического CSS + CSS-сплиттинг по роутам | `08` §2 |
| 🟡 | Доступность | `global.css:12-14,26,113-124,131-134` | нет `@media (prefers-reduced-motion)` | media-запрос с отключением transition | `@media (prefers-reduced-motion:reduce){*{transition:none!important}}` |
| 🟡 | Theme | `useTheme.ts:22-25`, `index.html:2`, `variables.css:32` | theme-flash: тёмный дефолт, `data-theme` после первой краски | инлайновый bootstrap до CSS | `08` §2 |
| 🟡 | Структурированные данные | `collegeInfo.ts:9` + `Contacts.tsx:44` (`http://`) | `sameAs` с http; logo 1249.2 KB | https + иконка 192 | `07` §3.1 |
| 🟡 | Конверсия/семантика | `src/components/Contacts.tsx:30-35` | `tel:`-ссылка закомментирована → телефон не кликабелен (номер есть: `collegeInfo.ts:7`) | раскомментировать `tel:`-блок, добавить `telephone` в схему и в карточку Бизнеса | `02` §2, `09` §1.5 |
| 🟡 | Slug-гигиена | `src/admin/store.ts:10-11`; `scripts/migrate-photoalbums.ts:31` (в карте `'р':'с'`); `src/server/utils/utils.ts:13,15` (`'м':'m'`, `'ь':''`); суффиксы albumId (`photoalbums.json:3,36,59,261,355,378,279`); дубль `photoalbums.json:229,280`; `db-migrate.ts:61` («malformed albumIds») | 3 разные функции slug; опечатка `'м':'м'` в админе и `'р':'с'` в миграции → кириллица, а `.replace(/[^a-z0-9-]/g,'-')` (`store.ts:11`, `migrate:32`) превращает её в дефисы: `spetsial-nosti` (`:141`), `muzykal-noe` (`:141`), `mel-nikova` (`:355`); хвосты `-38/-27/-25/-42/-46/-53` и `-1783547754363` (`:279`); 2 альбома с одним заголовком (`:229,280`); `photos[].id` пустой (74 совпадения `"id": ""`) | одна функция slug (серверная `utils.ts:10`), фикс карт, нормализация существующих albumId, реальные id фото | `{'р':'r','м':'m'}` + `.replace(/[^a-z0-9]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'')` |
| 🟡 | Контент | `DaiPage.tsx:8-11`, `DepartmentPage.tsx:4-6` | stub-страницы в индексе | `noindex` до появления контента | `<meta name="robots" content="noindex" />` |
| 🟡 | Сиротский контент | `public/data/photoalbums.json` (17 альбомов / 74 фото), `src/pages/PhotosPage.tsx:1-4` (`return null`), `src/admin/PreviewCard.tsx` (никем не импортируется) | 401.2 MB `public/media` не имеет ни одной страницы-альбома; `photos[].id` пустой (74 совпадения), `alt` = название альбома у 64 из 74 фото | решить: `/photos/<albumId>` (нормализованный slug + canonical, уникальные подписи, id фото) или удалить генерацию и 4 мёртвых файла | `02` §2, `06` §2 |
| 🟡 | Мёртвый код/CSS | `Achievements.css`, `Admission.css` (нигде не импортируются), `Hero.module.css:237-240` (`.heroImage` — класс не используется: grep → 1 вхождение в CSS), `PhotosPage.tsx:1-4` (сам объявлен obsolete, `return null`), `PhotosPage.module.css` + `PreviewCard.tsx:7` (компонент никем не импортируется; `grep 'PhotosPage-module'` и `'photoCard'` по `dist` → 0) | мёртвый код и CSS: 4 файла не участвуют в сборке | удалить `PhotosPage.tsx`, `PhotosPage.module.css`, `PreviewCard.tsx`, `PreviewCard.module.css`; вернуть hero как `<img>` | `08` §1–2 |
| 🟡 | Изображения/данные | `estradaDepartment.ts:58,61,64,67,69` (5 записей закомментированы), `public/instruments` (13 PNG), `daiPrograms.ts:12,21,30,39,48,57` → `public/foto/dai` (0 файлов) | 5 PNG (2.4 MB в `dist`) выгружаются, но не рендерятся (8 карточек вместо 13); пути `/dai` ведут в пустую папку | удалить неиспользуемые PNG; для `/dai` создать превью/WebP до запуска страницы | `06` §2 |
| 🟡 | PWA | `vite.config.js:42-43` | `name`/`short_name` («Музыкальное искусство эстрады» / «МИЭ») ≠ бренд сайта | правки `name`/`short_name` на бренд | `06` §6 |
| 🟢 | Плюсы (не чинить) | `Header.tsx:202`, `Footer.tsx:38`, `About.tsx:52`; `base:"/"` (`vite.config.js:14`); ISO-дат (`afisha.json:6`); 7 страниц с `Helmet`; `videoUtils.ts:4-12`; manifest icons присутствуют | alt у всех 29 `<img>`, landmarks, crawlable ссылки (`NewsPage.tsx:198,200`), flattening-футер (`Footer.tsx:21-23`), gzip JS/CSS 65/72/14 KB | сохранить; развивать | — |

## 3. Топ-5 критичных исправлений

1. **Пререндер + JSON-LD в первичном HTML.** Эффект: 42 новости, `/afisha`, `/videos`, `/library`, `/achievements` получают контент, meta и схемы в HTML без JS; снимает главный риск (CSR) сразу по всем категориям. Где брать: `seo-audit/01-struktura-i-render.md` §4, `07` §3.1–3.3, `08` §4 (условие: синхронное чтение `public/data/*.json`). Проверка: `curl -s https://jazzcollege48.ru/news/<slug> | grep -c 'application/ld+json'`, Вебмастер «JS-рендеринг».
2. **`public/robots.txt` + `public/sitemap.xml` + файлы верификации.** Эффект: Yandex получает карту из 54 URL с `lastmod`, админ исключён. Обязательное условие деплоя: файлы в `public/` (→ `dist/`), т. к. `scripts/deploy.js:40` очищает удалённый корень. Проверка: `curl -s https://jazzcollege48.ru/robots.txt`, Вебмастер «Карта сайта».
3. **Мета на всех 12 страницах + `canonical` + `og-image.png` + `favicon.svg` + `noindex` для admin.** Эффект: заголовок/описание/канонический URL у каждого URL, снипет с картинкой, админ не индексируется. Где брать: `03` §2–3. Проверка: `curl` + GSC «Проверка URL», Вебмастер «Важные фрагменты кода».
4. **LCP и вес страниц.** Hero как `<img fetchPriority="high">` + preload/preconnect; WebP-конвейер (sharp: 480/960/1920, сканы 1200 q70) — зарегистрировать `unplugin-imagemin` или скрипт; галерея `.slice(0,20)`; универсальный `width`/`height`+`loading="lazy"`; facade для iframe; `React.lazy`+`manualChunks`; сузить precache. Эффект: LCP с CSS-фона 517 KB на текстовый LCP, 20–26 MB → доли MB на страницу. Где брать: `06` §2–5. Проверка: Lighthouse, Coverage, Screaming Frog Page Weight.
5. **Гигиена данных для схем и снипетов.** Очистить `"null"` (`afisha.json:28-29,49-50`) при сохранении (`src/server/afisha/afisha.service.ts`) и при чтении; `startDate` из ISO `date`; `<time dateTime>`; добавить `/afisha/:slug`; генерировать видео-превью; clamp description 160; убрать эмодзи из title (`news.json:38`). Эффект: `Event`/`VideoObject` валидны, мусор «📍 null» исчезает, сниппеты чистые. Где брать: `07` §3.4–3.5. Проверка: validator.schema.org, Yandex validator, Вебмастер «Структура данных».

## 4. Оценки (максимум 10 баллов за категорию)

Оценки отражают состояние кода в репозитории; строки, помеченные «рантайм», подтверждать измерением на живом сайте.

| Категория | Балл | Что учтено (плюсы) | Что снято (минусы) |
|---|---|---|---|
| Индексация | **2/10** | crawlable pushState-URL (`BrowserRouter`, `base:"/"` `vite.config.js:14`), ASCII-slug'и (grep → кириллических нет), реальные `<a href>`/`Link` (`NewsPage.tsx:198,200`), flattening-футер (`Footer.tsx:21-23,51-73`) | пустой HTML (CSR, `dist/index.html:31`), нет robots.txt/sitemap/верификации, 5 URLs без meta, admin без `noindex` (`dist/admin.html:5-13`), мягкие 404 (`.htaccess:3-5`, `NewsDetailPage.tsx:50`), дубль `/videos2` (`VideosPage2.tsx:102`), SW-кэш маскирует 404 (`vite.config.js:28-39`), нет роута 404, indexable junk и тестовые альбомы, бэкенд в web-root |
| Метаданные | **3/10** | статические `lang="ru"`, charset, viewport, title, description (`index.html:2-10`), og/twitter на детали (`NewsDetailPage.tsx:64-78`), `Helmet` на 7 страницах incl. `canonical` на детали (`:64`) | 5 страниц без `Helmet`; `canonical` на 10; `og-image.png`/`favicon.svg`/`logo_minimalist.svg` отсутствуют; нет `theme-color`, `robots` meta, hreflang,Manifest-бренд «МИЭ»; 2 пустых description (`news.json:722,943`), обрезанный (`:7`); meta только после `fetch` (`NewsPage.tsx:110-113`) |
| Производительность | **2/10** | разумные gzip-размеры бандла (65.3 / 72.4 / 14.1 KB); `loading="lazy"` на части img; web-шрифтов нет → font-CLS нет; manifest icons существуют | LCP через CSS-фон, 517 KB, preload/preconnect/fetchPriority нет; 459.4 KB JS + 98.3 KB CSS render-blocking; код-сплиттинга нет (`App.tsx:19-29`); CSS всех страниц в одном блоке; 20–25 MB на главной; 26.3 MB галерея; 17 eager iframe; WebP не генерируется; precache ~8 MB; `dist` 168.1 MB; HTTP-кэш/сжатие — непроверено (рантайм) |
| Семантика | **7/10** | landmarks `header`/`nav`×3/`main`/`footer`; `h1` на 10 страницах; `<article>`-карточки; `alt` у всех 29 `<img>`; aria на контролах: `aria-label` — `Header.tsx:193` (бургер), `Header.tsx:224` (переключатель темы), `FloatingBackButton.tsx:30`, `ScrollToNext.tsx:48`, `ScrollToTop.tsx:31`; `aria-expanded` — `Header.tsx:194`; `aria-hidden` — `DrumSelector.tsx:95,104`. **==Выполнено==** (2026-12-01): Lightbox — `role="dialog"` + `aria-modal` + `aria-label` (`:94`), `aria-label` на `✕`/`‹`/`›`, миниатюры — `<button>` с `aria-label`/`aria-current` (`.thumbBtn:focus-visible`), фокус в окно при открытии / возврат при закрытии; alt галереи с названием (`title`-проп); дата новости в `<time dateTime>` (`NewsDetailPage.tsx:107`); `width`/`height` на картинках галереи Lightbox | `/afisha` без `h1` (`AfishaPage.tsx:57`); даты plaintext в карточках (`VideoCard.tsx:38-42`); ~23 `<img>` без размеров; нет breadcrumb, `<figure>`/`<figcaption>`; `ReactMarkdown` без `components` (`:97`); hover-only dropdown + mobile children вне DOM (`Header.tsx:148-166`); оба trigger без `aria-expanded`/`aria-controls` (`Header.tsx:90`, `:141-147`); DrumSelector — колесо/свайп, нет `tabIndex`/`onKeyDown`/`role="listbox"`; нет `prefers-reduced-motion` (кроме `NotFoundPage.module.css:83`); stub-страницы |
| Структурированные данные | **1/10** | данные готовы к схеме: ISO-дат (`afisha.json:6`), entity-поля, `alt`, cover-URL, `getEmbedUrl` (`videoUtils.ts:4-12`), реквизиты организации (`collegeInfo.ts:4-9`) | ноль JSON-LD/Microdata в репозитории (grep → 0); схемы нет ни на одном URL; `Event` ломает `"null"`; маршрута события нет; видео-превью нет; даты не в `<time>`; `sameAs` http; logo 1249.2 KB |

**Средняя: 2.6/10.** Порядок правок §3 поднимает Индексацию и Структурированные данные до 7–8, Производительность до 6–7 (после рантайм-подтверждения кэша и сжатия), Метаданные до 8, Семантику до 8.

## 5. Что проверять в рантайме (сводно)

Lighthouse (390×844, mobile emulation) — по `/`, `/news`, `/news/<slug>`, `/videos`, `/afisha`, `/graduates`:
1. LCP-элемент и время (ожидание: текст hero после правки на `<img fetchPriority="high">`), CLS, TBT; «Eliminate render-blocking resources»; «Reduced layout shifts from images».
2. Coverage (DevTools): доля использованных CSS-правил `main-BTLdfYC0.css` на каждой странице; доля JS, не выполненного на главной.
3. Network: payload страницы до/после правок; `.webp` вместо `.jpg`; превью видео; iframe-load после facade.
4. `curl -sI` заголовков: `Cache-Control` для `/data/*.json` и `/media/**`, gzip/brotli (`-H 'Accept-Encoding: br,gzip'`), `X-Robots-Tag` на `/admin*`, коды ответов на несуществующие пути.
5. `curl -s https://jazzcollege48.ru/robots.txt` и `/sitemap.xml` (появятся после правок), `curl -s https://jazzcollege48.ru/news/<slug> | grep -c 'application/ld+json'` (после пререндера — >0), `curl -s https://jazzcollege48.ru/nesushchestvuetsya/ | grep -c '<div id="root"></div>'` (мягкий 404 = HTML, не 404).
6. Search Console: «Проверка URL» → HTML с рендерингом (контент и дочерние ссылки меню), «Опыт работы»/CRUX, доля проиндексированных URL, «Правила» по `admin.html`, `VideosPage2.tsx:102`.
7. Яндекс.Вебмастер: «JS-рендеринг», «Статистика индексирования», «Важные фрагменты кода», «Мягкие 404», «Структура данных», «Карта сайта», «Топ-100», «Анализ индексирования»; `site:jazzcollege48.ru` и `link:site:jazzcollege48.ru`.
8. Yandex Images после правок путей (`graduates.ts:91,100,109`): проверка, что транслитерированные файлы открываются; `curl -sI` на кириллический путь `/Diploms/полянский.jpg` → 404.
9. PWA: DevTools → Service Worker / Application → Cache `api-cache`: нет ли закешированного index.html под ключом `/data/*.json`; поведение при офлайне; `autoUpdate` после деплоя.
10. Админ на проде: достижимость API (`https://jazzcollege48.ru/api/...`), сохранжение новости, slug-результат (тест с «м» в заглавии, `store.ts:10-11`).
11. Метрика: установка + события отправлений `ContactForm.tsx`; Webvisor.
12. Screaming Frog: обход 54 URL → «Hidden by CSS», «Blocks», Page Weight, заголовки (дубли `h1`/`h2` на `/afisha`), canonical-граф, hrefs на отсутствующие ресурсы (`og-image.png`, `favicon.svg`).
13. Валидаторы: validator.schema.org, Яндекс.Валидатор микроразметки, W3C HTML (iframe `frameBorder` `VideoCard.tsx:24-30`).
14. Keyboard: Tab по десктопному dropdown (trigger `<button>` `Header.tsx:90`, `onMouseEnter` `:87-88`) — открывается ли меню при фокусе, есть ли focus-стили (`_header_nav.module.css` grep `hover|focus` → только `:hover`); mobile-меню без мыши; Tab по Lightbox — **==Выполнено==** (2026-12-01): миниатюры теперь `<button>` (фокус должен до них доходить, Enter/Space переключают кадр), фокус при открытии уходит в окно и возвращается при закрытии, обводка `.thumbBtn:focus-visible`; стрелки ↑/↓ + Enter на `DrumSelector` (`:89-105`, `onWheel` `:92`) — **осталось**; screen reader: объявляет ли «Закрыть галерею» (`aria-label` `:97`), имя окна (`role="dialog"`+`aria-label`), счётчик и текущий кадр; объявляет ли выбранное значение пикера.
15. Theme-flash: first paint при `localStorage.theme='light'`; `data-theme` на `<html>` до JS.
16. `prefers-reduced-motion`: эмуляция reduced motion (`global.css:12-14,113-134`).
17. После пререндера: `dist/*.html` содержит текст hero, карточки, JSON-LD, canonical; `curl` без JS.

## 6. Разделение: код и инфраструктура

**Только код (репозиторий):** пререндер; `Helmet` на всех страницах; canonical/og/twitter; `h1` на `/afisha`; `<time>`; `width`/`height`+lazy; gallery slice; hero `<img>`; facade iframe; React.lazy+manualChunks; critical CSS inline; sharp/WebP скрипт; JSON-LD-генератор; `<figure>`/`figcaption`; Lightbox alt; `ReactMarkdown` components; aria/keyboard dropdown; aria+клавиатура Lightbox (`role="dialog"`, `aria-label`, миниатюры `<button>`) и `DrumSelector` (`role="listbox"`, `tabIndex`, `onKeyDown`); theme-bootstrap; `prefers-reduced-motion`; `noindex` admin.html; удаление мёртвого CSS и junk-файлов; `asset()` экранирование; фикс `createSlug`; типизация стора; `VITE_API_BASE_URL`; очистка `"null"` в afisha; фикс манифеста; удаление `dist/server` из деплоя.

**Только инфраструктура (Apache/CDN/хостинг, проверять в рантайме):** `Cache-Control` (short для `/data`, long для `/media`, immutable для hashed-ассетов), gzip/brotli, `X-Robots-Tag` для `/admin*`, `301` `/videos2`→`/videos`, коды 404 для несуществующих путей (а не отдачу `index.html` через SPA-правило `.htaccess:3-5`), HTTPS на `lokiigumnova.gosuslugi.ru`-ссылке, редирект http→https, время ответа сервера, TTFB (влияет на Lighthouse/CRUX), Yandex-верификация (файл = код, доступ = инфраструктура), «Карточка организации» (Яндекс.Бизнес), фид Яндекс.Афиша (партнёрство).

## 7. Порядок работ (2 недели)

1. День 1–2: `robots.txt`, `sitemap.xml`, файлы верификации в `public/`, `noindex` в `admin.html`, `favicon.svg`/`og-image.png`.
2. День 2–3: `Helmet` на 5 страницах, canonical на всех, clamp description, `h1` на `/afisha`, `<time>`, удаление junk/тестовых альбомов, экранирование `asset()`.
3. День 3–5: sharp/WebP конвейер, hero `<img>` + preload, `width`/`height`+lazy, gallery slice, facade iframe.
4. День 5–7: JSON-LD (организация/WebSite, NewsArticle, BreadcrumbList, Event, VideoObject) + очистка `"null"`.
5. День 7–10: `React.lazy`+`manualChunks`, critical CSS inline, theme-bootstrap, `prefers-reduced-motion`, aria/keyboard dropdown.
6. День 10–14: пререндер; затем измерительный прогон §5 и итерация.

Все примеры кода в отчётах — правки, которые предлагается внести; в репозитории на время аудита они не применены (аудит read-only).
